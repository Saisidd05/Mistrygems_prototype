import { getDatabase } from './mongodb.js'

let cachedKeys = null
let cachedWebPush = null

async function getWebPush() {
  if (cachedWebPush) return cachedWebPush
  try {
    const mod = await import('web-push')
    cachedWebPush = mod.default || mod
    return cachedWebPush
  } catch (err) {
    console.error('web-push unavailable (non-fatal):', err?.message || err)
    return null
  }
}

/**
 * Returns the VAPID keypair (prefers env vars VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY,
 * otherwise auto-generates once and persists in MongoDB app_config so background
 * Web Push works out of the box without manual key setup).
 */
export async function getVapidKeys() {
  const webpush = await getWebPush()
  if (!webpush) return { publicKey: '', privateKey: '' }

  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    const keys = {
      publicKey: process.env.VAPID_PUBLIC_KEY.trim(),
      privateKey: process.env.VAPID_PRIVATE_KEY.trim(),
    }
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:support@mistrygems.in',
      keys.publicKey,
      keys.privateKey
    )
    return keys
  }

  if (cachedKeys) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:support@mistrygems.in',
      cachedKeys.publicKey,
      cachedKeys.privateKey
    )
    return cachedKeys
  }

  const db = await getDatabase()
  const config = db.collection('app_config')
  const existing = await config.findOne({ _id: 'vapid_keys' })

  if (existing?.publicKey && existing?.privateKey) {
    cachedKeys = { publicKey: existing.publicKey, privateKey: existing.privateKey }
  } else {
    const generated = webpush.generateVAPIDKeys()
    try {
      await config.insertOne({
        _id: 'vapid_keys',
        publicKey: generated.publicKey,
        privateKey: generated.privateKey,
        createdAt: new Date(),
      })
      cachedKeys = generated
    } catch {
      const refetched = await config.findOne({ _id: 'vapid_keys' })
      cachedKeys = refetched?.publicKey
        ? { publicKey: refetched.publicKey, privateKey: refetched.privateKey }
        : generated
    }
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:support@mistrygems.in',
    cachedKeys.publicKey,
    cachedKeys.privateKey
  )
  return cachedKeys
}

/**
 * Sends a Web Push notification to all saved browser/PWA subscriptions of targetUserId.
 * Automatically prunes expired (404/410) push subscriptions.
 */
export async function sendPushToUser(targetUserId, payload) {
  if (!targetUserId) return
  try {
    const webpush = await getWebPush()
    if (!webpush) return
    const keys = await getVapidKeys()
    if (!keys.publicKey || !keys.privateKey) return

    const db = await getDatabase()
    const subsCollection = db.collection('push_subscriptions')
    const target = String(targetUserId)
    const subscriptions = await subsCollection
      .find({ $or: [{ userId: target }, { userIds: target }] })
      .toArray()

    if (!subscriptions.length) return

    const body = JSON.stringify(payload)
    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(sub.subscription, body, {
            TTL: payload.type === 'incoming-call' ? 60 : 3600,
            urgency: payload.type === 'incoming-call' ? 'high' : 'normal',
          })
        } catch (err) {
          const status = err?.statusCode
          if (status === 404 || status === 410) {
            await subsCollection.deleteOne({ _id: sub._id }).catch(() => {})
          }
        }
      })
    )
  } catch (err) {
    console.error('Web Push delivery error:', err)
  }
}
