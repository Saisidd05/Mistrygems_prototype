import jwt from 'jsonwebtoken'
import { getDatabase } from '../db/mongodb.js'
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

export default async function handler(req, res) {
  const user = getUserFromRequest(req)
  if (!user) {
    return res.status(401).json({ error: 'A valid authentication token is required.' })
  }

  try {
    const db = await getDatabase()
    const calls = db.collection('calls')

    // ── GET: Poll incoming call or specific call state ─────────────────────
    if (req.method === 'GET') {
      const { incoming, callId } = req.query || {}

      if (incoming === '1') {
        const cutoff = new Date(Date.now() - 60_000)
        const ringing = await calls.findOne(
          {
            calleeId: user.id,
            status: 'ringing',
            createdAt: { $gte: cutoff },
          },
          { sort: { createdAt: -1 } }
        )

        if (!ringing) {
          return res.status(200).json({ call: null })
        }

        return res.status(200).json({
          call: {
            id: ringing.callId,
            callerId: ringing.callerId,
            callerName: ringing.callerName,
            calleeId: ringing.calleeId,
            calleeName: ringing.calleeName,
            callType: ringing.callType,
            status: ringing.status,
            offer: ringing.offer,
            createdAt: ringing.createdAt,
          },
        })
      }

      if (callId) {
        const doc = await calls.findOne({ callId: String(callId) })
        if (!doc) {
          return res.status(404).json({ error: 'Call session not found.' })
        }
        if (doc.callerId !== user.id && doc.calleeId !== user.id) {
          return res.status(403).json({ error: 'Not authorized for this call.' })
        }

        return res.status(200).json({
          id: doc.callId,
          callerId: doc.callerId,
          callerName: doc.callerName,
          calleeId: doc.calleeId,
          calleeName: doc.calleeName,
          callType: doc.callType,
          status: doc.status,
          offer: doc.offer ?? null,
          answer: doc.answer ?? null,
          callerCandidates: doc.callerCandidates ?? [],
          calleeCandidates: doc.calleeCandidates ?? [],
          createdAt: doc.createdAt,
        })
      }

      return res.status(400).json({ error: 'Provide incoming=1 or callId.' })
    }

    // ── POST: Signaling actions (start, answer, ice, decline, end) ─────────
    if (req.method === 'POST') {
      const { action, callId, calleeId, calleeName, callType, offer, answer, candidate } = req.body || {}

      if (action === 'start') {
        if (!calleeId || !offer) {
          return res.status(400).json({ error: 'calleeId and offer are required.' })
        }
        const newCallId = `CALL-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        const callerName = user.workshopName || user.companyName || user.name || 'Mistry Gems User'

        // End any stale ringing calls from the same caller to the same callee
        await calls.updateMany(
          { callerId: user.id, calleeId: String(calleeId), status: 'ringing' },
          { $set: { status: 'ended', endedAt: new Date() } }
        )

        const doc = {
          callId: newCallId,
          callerId: user.id,
          callerName,
          calleeId: String(calleeId),
          calleeName: String(calleeName || 'Contact'),
          callType: callType === 'video' ? 'video' : 'audio',
          status: 'ringing',
          offer,
          answer: null,
          callerCandidates: [],
          calleeCandidates: [],
          createdAt: new Date(),
        }

        await calls.insertOne(doc)

        // Fire background Web Push so the callee gets notified even when the website is closed
        const isCallerWorkshop =
          user.accountType === 'workshop' ||
          (!user.accountType && !String(user.role || '').toLowerCase().includes('industry'))
        const targetChatBase = isCallerWorkshop ? '/industry/chats' : '/workshop/chats'
        const callUrl = `${targetChatBase}?incomingCall=${encodeURIComponent(doc.callId)}`
        void sendPushToUser(doc.calleeId, {
          type: 'incoming-call',
          purpose: 'Incoming Call',
          callId: doc.callId,
          callType: doc.callType,
          callerName: doc.callerName,
          title: `Mistry Gems · Incoming ${doc.callType === 'video' ? 'Video' : 'Voice'} Call`,
          body: `${doc.callerName} is calling you`,
          tag: `call-${doc.callId}`,
          url: callUrl,
        })

        return res.status(201).json({
          id: doc.callId,
          status: doc.status,
          callType: doc.callType,
        })
      }

      if (!callId) {
        return res.status(400).json({ error: 'callId is required.' })
      }

      const existing = await calls.findOne({ callId: String(callId) })
      if (!existing) {
        return res.status(404).json({ error: 'Call session not found.' })
      }
      if (existing.callerId !== user.id && existing.calleeId !== user.id) {
        return res.status(403).json({ error: 'Not authorized for this call.' })
      }

      if (action === 'answer') {
        if (!answer) {
          return res.status(400).json({ error: 'answer SDP is required.' })
        }
        await calls.updateOne(
          { callId: String(callId) },
          { $set: { status: 'accepted', answer, answeredAt: new Date() } }
        )
        return res.status(200).json({ ok: true, status: 'accepted' })
      }

      if (action === 'ice') {
        if (!candidate) {
          return res.status(400).json({ error: 'ICE candidate is required.' })
        }
        const field = existing.callerId === user.id ? 'callerCandidates' : 'calleeCandidates'
        await calls.updateOne(
          { callId: String(callId) },
          { $push: { [field]: candidate } }
        )
        return res.status(200).json({ ok: true })
      }

      if (action === 'decline') {
        await calls.updateOne(
          { callId: String(callId) },
          { $set: { status: 'declined', endedAt: new Date() } }
        )
        return res.status(200).json({ ok: true, status: 'declined' })
      }

      if (action === 'end') {
        await calls.updateOne(
          { callId: String(callId) },
          { $set: { status: 'ended', endedAt: new Date() } }
        )
        return res.status(200).json({ ok: true, status: 'ended' })
      }

      return res.status(400).json({ error: 'Unknown call action.' })
    }

    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    console.error('Call signaling API error:', error)
    return res.status(500).json({ error: 'Unable to process call request right now.' })
  }
}
