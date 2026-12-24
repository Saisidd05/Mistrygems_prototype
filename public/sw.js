const CACHE_NAME = 'mistry-gems-v6'
const APP_SHELL = ['/', '/manifest.json', '/logo-icon.png', '/notification-sound.mp3', '/call-ringtone.mp3']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  )
})

// Handle background Web Push notifications (even when the user is NOT on the website)
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { title: 'Mistry Gems', body: event.data ? event.data.text() : 'You have a new alert.' }
  }

  const isIncomingCall = payload.type === 'incoming-call'
  const purposeLabel = payload.purpose || (isIncomingCall ? 'Incoming Call' : payload.type === 'chat' ? 'Chat Message' : 'Update')
  const title = payload.title || `Mistry Gems · ${purposeLabel}`
  const options = {
    body: payload.body || (isIncomingCall ? 'Someone is calling you on Mistry Gems' : 'New notification'),
    icon: '/logo-icon.png',
    badge: '/logo-icon.png',
    tag: payload.tag || (isIncomingCall ? `call-${payload.callId || Date.now()}` : 'mistry-gems-push'),
    renotify: true,
    requireInteraction: isIncomingCall,
    silent: false,
    vibrate: isIncomingCall ? [300, 150, 300, 150, 300, 150, 300] : [180, 100, 180],
    data: {
      url: payload.url || '/',
      type: payload.type || 'alert',
      callId: payload.callId || null,
    },
    ...(isIncomingCall
      ? {
          actions: [
            {
              action: 'accept',
              title: payload.callType === 'video' ? 'Answer Video Call' : 'Answer Voice Call',
            },
            { action: 'decline', title: 'Decline' },
          ],
        }
      : {}),
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {}
  const action = event.action
  event.notification.close()

  let targetUrl = data.url || '/'
  if (data.type === 'incoming-call' && data.callId) {
    const sep = targetUrl.includes('?') ? '&' : '?'
    if (action === 'decline') {
      targetUrl = `${targetUrl}${sep}callAction=decline`
    } else if (action === 'accept') {
      targetUrl = `${targetUrl}${sep}callAction=accept`
    }
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus()
          if ('navigate' in client && targetUrl) {
            client.navigate(targetUrl).catch(() => {})
          }
          return
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl)
      }
    })
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.url.includes('/api/')) return

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone))
        }
        return response
      })
      .catch(() => caches.match(request))
  )
})
