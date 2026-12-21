import jwt from 'jsonwebtoken'
import { getDatabase, getIndustryDatabase } from '../db/mongodb.js'
import { sendPushToUser } from '../db/pushHelper.js'

const JWT_SECRET = process.env.JWT_SECRET || 'mistry-gems-local-secret-key-12345'

function getUserFromRequest(req) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET)
    return typeof payload.id === 'string' ? payload : null
  } catch {
    return null
  }
}

function isWorkshop(user) {
  return (
    user.accountType === 'workshop' ||
    (!user.accountType && !String(user.role || '').toLowerCase().includes('industry'))
  )
}

export default async function handler(req, res) {
  const user = getUserFromRequest(req)
  if (!user) {
    return res.status(401).json({ error: 'A valid authentication token is required.' })
  }

  try {
    const db = await getDatabase()
    const chats = db.collection('chats')
    const presence = db.collection('chat_presence')
    const workshopUser = isWorkshop(user)
    const now = Date.now()

    // Keep active user presence alive
    await presence.updateOne(
      { userId: user.id },
      { $set: { userId: user.id, lastSeen: new Date() } },
      { upsert: true }
    )

    // ── GET ─────────────────────────────────────────────────────────────────
    if (req.method === 'GET') {
      const { workshopId, customerId, threads, resolveCustomer, email, name } = req.query || {}

      // Resolve a workshop customer card (by email or existing id) to a registered industry user id
      if (workshopUser && resolveCustomer === '1') {
        const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
        if (cleanEmail) {
          const emailRegex = new RegExp(`^${cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
          const industryDb = await getIndustryDatabase().catch(() => null)
          const matchedIndustry =
            (industryDb ? await industryDb.collection('users').findOne({ email: emailRegex }) : null) ||
            (await db.collection('users').findOne({ email: emailRegex }))
          if (matchedIndustry) {
            const peerId = String(matchedIndustry.id || matchedIndustry._id)
            const peerName = String(
              matchedIndustry.companyName || matchedIndustry.name || name || 'Industry Customer'
            )
            return res.status(200).json({ peerId, peerName, registered: true })
          }
        }
        return res.status(200).json({
          peerId: String(customerId || ''),
          peerName: String(name || 'Customer'),
          registered: false,
        })
      }

      // Workshop: list all unique conversation threads
      if (workshopUser && threads === '1') {
        const workshopOrClauses = [
          { workshopId: user.id },
          { senderId: user.id },
          { receiverId: user.id },
        ]
        if (user.workshopId && user.workshopId !== user.id) {
          workshopOrClauses.push({ workshopId: user.workshopId })
        }
        const allMessages = await chats
          .find({ $or: workshopOrClauses })
          .sort({ createdAt: -1 })
          .toArray()

        const threadMap = {}
        for (const msg of allMessages) {
          const isFromMe = msg.senderId === user.id || (user.workshopId && msg.senderId === user.workshopId)
          const cid = isFromMe ? (msg.receiverId || msg.userId) : msg.senderId
          if (!cid || cid === user.id) continue
          if (!threadMap[cid]) {
            threadMap[cid] = {
              customerId: cid,
              customerName: isFromMe ? (msg.receiverName || cid) : (msg.senderName || cid),
              lastMessage: msg.text || (msg.attachment?.name ? `📎 ${msg.attachment.name}` : ''),
              lastAt: msg.createdAt,
              unread: 0,
            }
          }
          if (!msg.readByWorkshop && !isFromMe) {
            threadMap[cid].unread += 1
          }
        }

        return res.status(200).json(Object.values(threadMap))
      }

      // Industry: list every workshop conversation
      if (!workshopUser && threads === '1') {
        const allMessages = await chats
          .find({
            $or: [
              { userId: user.id },
              { senderId: user.id },
              { receiverId: user.id },
            ],
          })
          .sort({ createdAt: -1 })
          .toArray()

        const threadMap = {}
        for (const msg of allMessages) {
          const wid = msg.workshopId
          if (!wid) continue
          if (!threadMap[wid]) {
            const isWorkshopMessage = msg.senderId === wid
            threadMap[wid] = {
              workshopId: wid,
              workshopName: isWorkshopMessage
                ? (msg.senderName || wid)
                : (msg.receiverName || wid),
              lastMessage: msg.text || (msg.attachment?.name ? `📎 ${msg.attachment.name}` : ''),
              lastAt: msg.createdAt,
              unread: 0,
            }
          }
          if (msg.senderId === wid && !msg.readByIndustry) {
            threadMap[wid].unread += 1
          }
        }

        return res.status(200).json(Object.values(threadMap))
      }

      // Workshop: messages with a specific industry customer
      if (workshopUser && customerId) {
        const targetId = String(customerId)
        const workshopIds = [user.id]
        if (user.workshopId && user.workshopId !== user.id) workshopIds.push(user.workshopId)
        const messages = await chats
          .find({
            $or: [
              { workshopId: { $in: workshopIds }, senderId: targetId },
              { workshopId: { $in: workshopIds }, senderId: { $in: workshopIds }, receiverId: targetId },
              { senderId: targetId, receiverId: { $in: workshopIds } },
              { senderId: { $in: workshopIds }, receiverId: targetId },
            ],
          })
          .sort({ createdAt: 1 })
          .toArray()

        await chats.updateMany(
          { workshopId: { $in: workshopIds }, senderId: targetId, readByWorkshop: { $ne: true } },
          { $set: { readByWorkshop: true } }
        )

        // Presence & typing info for customer
        const targetPresence = await presence.findOne({ userId: targetId })
        const isOnline = targetPresence?.lastSeen ? (now - new Date(targetPresence.lastSeen).getTime() < 10000) : false
        const isTyping = targetPresence?.typingTo === user.id && targetPresence?.typingAt ? (now - new Date(targetPresence.typingAt).getTime() < 4000) : false

        const formatted = messages.map(m => ({
          id: m.id || String(m._id),
          workshopId: m.workshopId,
          senderId: m.senderId,
          senderName: m.senderName || 'Customer',
          text: m.text || '',
          attachment: m.attachment || null,
          createdAt: m.createdAt,
          isSelf: m.senderId === user.id,
        }))

        return res.status(200).json({ messages: formatted, isOnline, isTyping })
      }

      // Industry customer: messages with a specific workshop
      if (!workshopUser) {
        if (!workshopId) {
          return res.status(400).json({ error: 'workshopId parameter is required.' })
        }

        const targetId = String(workshopId)
        const messages = await chats
          .find({
            workshopId: targetId,
            $or: [
              { senderId: user.id },
              { senderId: targetId, receiverId: user.id },
            ],
          })
          .sort({ createdAt: 1 })
          .toArray()

        await chats.updateMany(
          { workshopId: targetId, senderId: targetId, receiverId: user.id, readByIndustry: { $ne: true } },
          { $set: { readByIndustry: true } }
        )

        // Presence & typing info for workshop
        const targetPresence = await presence.findOne({ userId: targetId })
        const isOnline = targetPresence?.lastSeen ? (now - new Date(targetPresence.lastSeen).getTime() < 10000) : false
        const isTyping = targetPresence?.typingTo === user.id && targetPresence?.typingAt ? (now - new Date(targetPresence.typingAt).getTime() < 4000) : false

        const formatted = messages.map(m => ({
          id: m.id || String(m._id),
          workshopId: m.workshopId,
          senderId: m.senderId,
          senderName: m.senderName || 'User',
          text: m.text || '',
          attachment: m.attachment || null,
          createdAt: m.createdAt,
          isSelf: m.senderId === user.id,
        }))

        return res.status(200).json({ messages: formatted, isOnline, isTyping })
      }

      return res.status(400).json({ error: 'Missing query parameters.' })
    }

    // ── POST ────────────────────────────────────────────────────────────────
    if (req.method === 'POST') {
      const { workshopId, workshopName, text, attachment, receiverId, receiverName, typingTo } = req.body || {}

      // Typing heartbeat
      if (typingTo) {
        await presence.updateOne(
          { userId: user.id },
          { $set: { userId: user.id, lastSeen: new Date(), typingTo: String(typingTo), typingAt: new Date() } },
          { upsert: true }
        )
        return res.status(200).json({ ok: true })
      }

      const trimmedText = typeof text === 'string' ? text.trim() : ''
      let sanitizedAttachment = null
      if (attachment && typeof attachment === 'object' && typeof attachment.dataUrl === 'string' && attachment.dataUrl.startsWith('data:')) {
        if (attachment.dataUrl.length > 4_000_000) {
          return res.status(413).json({ error: 'Attachment is too large. Maximum size is 2.5 MB.' })
        }
        sanitizedAttachment = {
          name: String(attachment.name || 'attachment').slice(0, 180),
          type: String(attachment.type || 'application/octet-stream').slice(0, 100),
          size: Number(attachment.size || 0),
          dataUrl: attachment.dataUrl,
        }
      }

      if (!trimmedText && !sanitizedAttachment) {
        return res.status(400).json({ error: 'Message text or attachment is required.' })
      }

      // Workshop replying to industry customer
      if (workshopUser) {
        if (!receiverId) {
          return res.status(400).json({ error: 'receiverId is required for workshop replies.' })
        }
        const newMessage = {
          id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          workshopId: user.id,
          senderId: user.id,
          senderName: user.workshopName || user.name || 'Workshop',
          receiverId: String(receiverId),
          receiverName: receiverName || 'Customer',
          text: trimmedText,
          attachment: sanitizedAttachment,
          createdAt: new Date().toISOString(),
          readByWorkshop: true,
          readByIndustry: false,
        }
        await chats.insertOne(newMessage)
        // Clear typing status on send
        await presence.updateOne({ userId: user.id }, { $unset: { typingTo: '', typingAt: '' } })

        // Background push notification to industry customer (awaited with timeout for Vercel)
        await Promise.race([
          sendPushToUser(newMessage.receiverId, {
            type: 'chat',
            purpose: 'Chat Message',
            title: `Mistry Gems · Chat Message`,
            body: `${newMessage.senderName}: ${newMessage.text || (newMessage.attachment?.name ? `📎 ${newMessage.attachment.name}` : 'Sent you a message')}`,
            tag: `chat-${user.id}`,
            url: `/industry/chats?workshopId=${encodeURIComponent(user.id)}&workshopName=${encodeURIComponent(newMessage.senderName)}`,
          }),
          new Promise(resolve => setTimeout(resolve, 2500)),
        ])

        return res.status(201).json({ ...newMessage, isSelf: true })
      }

      // Industry customer sending to workshop
      if (!workshopId) {
        return res.status(400).json({ error: 'workshopId is required.' })
      }
      const newMessage = {
        id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        workshopId: String(workshopId),
        userId: user.id,
        senderId: user.id,
        senderName: user.name || 'Industry Customer',
        receiverName: workshopName || '',
        text: trimmedText,
        attachment: sanitizedAttachment,
        createdAt: new Date().toISOString(),
        readByWorkshop: false,
        readByIndustry: true,
      }
      await chats.insertOne(newMessage)
      // Clear typing status on send
      await presence.updateOne({ userId: user.id }, { $unset: { typingTo: '', typingAt: '' } })

      // Background push notification to workshop (awaited with timeout for Vercel)
      await Promise.race([
        sendPushToUser(newMessage.workshopId, {
          type: 'chat',
          purpose: 'Chat Message',
          title: `Mistry Gems · Chat Message`,
          body: `${newMessage.senderName}: ${newMessage.text || (newMessage.attachment?.name ? `📎 ${newMessage.attachment.name}` : 'Sent you a message')}`,
          tag: `chat-${user.id}`,
          url: `/workshop/chats?customerId=${encodeURIComponent(user.id)}&customerName=${encodeURIComponent(newMessage.senderName)}`,
        }),
        new Promise(resolve => setTimeout(resolve, 2500)),
      ])

      return res.status(201).json({ ...newMessage, isSelf: true })
    }

    res.setHeader('Allow', ['GET', 'POST'])
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    console.error('Chat API error:', error)
    return res.status(500).json({ error: 'Failed to process chat request.' })
  }
}
