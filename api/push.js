import jwt from 'jsonwebtoken'
import { getDatabase } from '../db/mongodb.js'
import { getVapidKeys } from '../db/pushHelper.js'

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
  try {
    // Public endpoint to retrieve VAPID public key for PushManager.subscribe()
    if (req.method === 'GET') {
      const { publicKey } = await getVapidKeys()
      return res.status(200).json({ publicKey })
    }

    const user = getUserFromRequest(req)
    if (!user) {
      return res.status(401).json({ error: 'A valid authentication token is required.' })
    }

    const db = await getDatabase()
    const subs = db.collection('push_subscriptions')

    // Save or refresh a user's browser/PWA push subscription
    if (req.method === 'POST') {
      const { subscription } = req.body || {}
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return res.status(400).json({ error: 'Valid PushSubscription object is required.' })
      }

      const userIds = Array.from(
        new Set([user.id, user.companyId, user.workshopId].filter(Boolean).map(String))
      )

      await subs.updateOne(
        { endpoint: String(subscription.endpoint) },
        {
          $set: {
            userId: user.id,
            userIds,
            accountType: user.accountType || 'workshop',
            endpoint: String(subscription.endpoint),
            subscription,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      )

      return res.status(200).json({ ok: true })
    }

    // Unsubscribe on logout
    if (req.method === 'DELETE') {
      const { endpoint } = req.body || {}
      if (endpoint) {
        await subs.deleteOne({ userId: user.id, endpoint: String(endpoint) })
      } else {
        await subs.deleteMany({ userId: user.id })
      }
      return res.status(200).json({ ok: true })
    }

    res.setHeader('Allow', 'GET, POST, DELETE')
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    console.error('Push subscription API error:', error)
    return res.status(500).json({ error: 'Unable to process push subscription.' })
  }
}
