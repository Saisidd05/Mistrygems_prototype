import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, BellRing, MessageCircle, Volume2, VolumeX, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAccountType, useAuth } from './AuthContext'
import { useAppData } from './AppDataContext'

export interface ChatThreadNotification {
  id: string
  name: string
  lastMessage: string
  lastAt: string
  unread: number
}

export interface NotificationPopupItem {
  id: string
  kind: 'chat' | 'alert'
  title: string
  message: string
  timestamp: string
  unread?: number
  actionLabel?: string
  thread?: ChatThreadNotification
  route?: string
}

export interface TriggerNotificationOptions {
  id?: string
  title: string
  message: string
  route?: string
  actionLabel?: string
  tag?: string
  playSound?: boolean
  showBrowserPopup?: boolean
}

interface ChatNotificationContextValue {
  threads: ChatThreadNotification[]
  unreadCount: number
  openChat: (thread: ChatThreadNotification) => void
  setViewingConversation: (id: string | null) => void
  soundEnabled: boolean
  toggleSound: () => void
  playNotificationSound: () => void
  notificationPermission: NotificationPermission | 'unsupported'
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>
  triggerNotification: (options: TriggerNotificationOptions) => void
}

const ChatNotificationContext = createContext<ChatNotificationContextValue | undefined>(undefined)

function getToken() {
  try {
    const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
    return saved ? (JSON.parse(saved)?.token || '') : ''
  } catch {
    return ''
  }
}

function formatArrival(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Now'
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function getInitialPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

async function showNativeBrowserNotification(
  title: string,
  body: string,
  tag: string,
  route: string | undefined,
  onNavigate?: () => void
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  const options: NotificationOptions & { vibrate?: number[]; data?: { url?: string } } = {
    body: body.length > 120 ? `${body.slice(0, 120)}…` : body,
    icon: '/logo-icon.png',
    badge: '/logo-icon.png',
    tag,
    silent: false,
    data: { url: route || '/' },
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration()
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options)
        return
      }
    }
  } catch {
    // Fall back to window.Notification below
  }

  try {
    const notification = new Notification(title, options)
    window.setTimeout(() => notification.close(), 6000)
    notification.onclick = () => {
      window.focus()
      onNavigate?.()
      notification.close()
    }
  } catch {
    // Native notification blocked silently
  }
}

export function ChatNotificationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const { notifications: appNotifications } = useAppData()
  const location = useLocation()
  const navigate = useNavigate()
  const [threads, setThreads] = useState<ChatThreadNotification[]>([])
  const [popups, setPopups] = useState<NotificationPopupItem[]>([])
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mistry-chat-sound') !== 'off')
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    getInitialPermission
  )

  const initialized = useRef(false)
  const previousUnread = useRef<Record<string, number>>({})
  const previousLastAt = useRef<Record<string, string>>({})
  const seenAppNotificationIds = useRef<Set<string>>(new Set())
  const appNotificationsInitialized = useRef(false)
  const viewingConversation = useRef<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const isIndustry = getAccountType(user) === 'industry'

  // Preload & unlock custom /notification-sound.mp3 on first user interaction
  useEffect(() => {
    const audio = new Audio('/notification-sound.mp3')
    audio.preload = 'auto'
    audio.volume = 0.85
    audioRef.current = audio

    const unlock = () => {
      if (!audioRef.current) return
      const a = audioRef.current
      a.muted = true
      void a.play().then(() => {
        a.pause()
        a.currentTime = 0
        a.muted = false
      }).catch(() => {
        a.muted = false
      })
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }

    window.addEventListener('pointerdown', unlock, { passive: true })
    window.addEventListener('keydown', unlock, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  // Request browser notification permission automatically once authenticated (if not yet decided)
  useEffect(() => {
    if (!isAuthenticated || typeof window === 'undefined' || !('Notification' in window)) return
    setNotificationPermission(Notification.permission)
    if (Notification.permission === 'default') {
      const askOnInteraction = () => {
        if (Notification.permission === 'default') {
          void Notification.requestPermission().then(result => {
            setNotificationPermission(result)
          }).catch(() => {})
        }
        window.removeEventListener('pointerdown', askOnInteraction)
      }
      window.addEventListener('pointerdown', askOnInteraction, { once: true, passive: true })
      return () => window.removeEventListener('pointerdown', askOnInteraction)
    }
  }, [isAuthenticated])

  const requestNotificationPermission = useCallback(async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported')
      return 'unsupported'
    }
    try {
      const result = await Notification.requestPermission()
      setNotificationPermission(result)
      return result
    } catch {
      const current = Notification.permission
      setNotificationPermission(current)
      return current
    }
  }, [])

  const playNotificationSound = useCallback(() => {
    if (!soundEnabled) return
    try {
      const base = audioRef.current ?? new Audio('/notification-sound.mp3')
      // Clone if already playing so rapid back-to-back alerts don't get cut off
      const audio = !base.paused && base.currentTime > 0
        ? new Audio('/notification-sound.mp3')
        : base
      audio.muted = false
      audio.volume = 0.85
      audio.currentTime = 0
      void audio.play().catch(() => {})
    } catch {
      // sound playback is best-effort
    }
  }, [soundEnabled])

  const openChat = useCallback((thread: ChatThreadNotification) => {
    const path = isIndustry
      ? `/industry/chats?workshopId=${encodeURIComponent(thread.id)}&workshopName=${encodeURIComponent(thread.name)}`
      : `/workshop/chats?customerId=${encodeURIComponent(thread.id)}&customerName=${encodeURIComponent(thread.name)}`
    setPopups(current => current.filter(item => item.id !== `chat-${thread.id}`))
    navigate(path)
  }, [isIndustry, navigate])

  const triggerNotification = useCallback((options: TriggerNotificationOptions) => {
    const popupId = options.id || `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const nowIso = new Date().toISOString()
    const popupItem: NotificationPopupItem = {
      id: popupId,
      kind: 'alert',
      title: options.title,
      message: options.message,
      timestamp: nowIso,
      actionLabel: options.actionLabel || (options.route ? 'View →' : undefined),
      route: options.route,
    }

    setPopups(current => [...current.filter(item => item.id !== popupId), popupItem].slice(-4))

    if (options.playSound !== false) {
      playNotificationSound()
    }

    if (options.showBrowserPopup !== false) {
      void showNativeBrowserNotification(
        options.title,
        options.message,
        options.tag || popupId,
        options.route,
        options.route ? () => navigate(options.route!) : undefined
      )
    }
  }, [navigate, playNotificationSound])

  const setViewingConversation = useCallback((id: string | null) => {
    viewingConversation.current = id
  }, [])

  const toggleSound = useCallback(() => {
    setSoundEnabled(current => {
      const next = !current
      localStorage.setItem('mistry-chat-sound', next ? 'on' : 'off')
      if (next) {
        try {
          const audio = audioRef.current ?? new Audio('/notification-sound.mp3')
          audio.muted = false
          audio.volume = 0.85
          audio.currentTime = 0
          void audio.play().catch(() => {})
        } catch {
          // ignore
        }
      }
      return next
    })
  }, [])

  useEffect(() => {
    initialized.current = false
    previousUnread.current = {}
    previousLastAt.current = {}
    seenAppNotificationIds.current.clear()
    appNotificationsInitialized.current = false
    setThreads([])
    setPopups([])
  }, [user?.id, isAuthenticated])

  // Watch AppDataContext notifications for new system/job/quotation alerts
  useEffect(() => {
    if (!isAuthenticated || !user) return
    if (!appNotificationsInitialized.current) {
      if (appNotifications.length > 0) {
        appNotifications.forEach(item => seenAppNotificationIds.current.add(item.id))
        appNotificationsInitialized.current = true
      }
      return
    }

    const freshAlerts = appNotifications.filter(item => !item.read && !seenAppNotificationIds.current.has(item.id))
    appNotifications.forEach(item => seenAppNotificationIds.current.add(item.id))

    if (freshAlerts.length > 0) {
      const targetRoute = isIndustry ? '/industry/notifications' : '/workshop/notifications'
      freshAlerts.slice(0, 3).forEach(alert => {
        triggerNotification({
          id: `app-${alert.id}`,
          title: alert.title || 'Mistry Gems Alert',
          message: alert.message,
          route: targetRoute,
          actionLabel: 'View Notification →',
          tag: `app-${alert.id}`,
          playSound: false,
        })
      })
      playNotificationSound()
    }
  }, [appNotifications, isAuthenticated, user, isIndustry, triggerNotification, playNotificationSound])

  useEffect(() => {
    if (!isAuthenticated || !user) return
    let cancelled = false
    let timer: number | undefined

    const refresh = async () => {
      try {
        const token = getToken()
        if (!token) return
        const response = await fetch('/api/chat?threads=1', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok || cancelled) return
        const data = await response.json()
        const next = (Array.isArray(data) ? data : [])
          .map(item => ({
            id: String(isIndustry ? item.workshopId : item.customerId),
            name: String(isIndustry ? item.workshopName : item.customerName),
            lastMessage: String(item.lastMessage || ''),
            lastAt: String(item.lastAt || ''),
            unread: Number(item.unread || 0),
          }))
          .sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()) as ChatThreadNotification[]

        const oldUnread = previousUnread.current
        const oldLastAt = previousLastAt.current

        const newMessages = initialized.current
          ? next.filter(thread => {
              const unreadIncreased = thread.unread > (oldUnread[thread.id] || 0)
              const timestampChanged = Boolean(thread.lastAt && thread.lastAt !== oldLastAt[thread.id] && thread.unread > 0)
              return (unreadIncreased || timestampChanged) && viewingConversation.current !== thread.id
            })
          : next.filter(thread => thread.unread > 0 && viewingConversation.current !== thread.id)

        previousUnread.current = Object.fromEntries(next.map(thread => [thread.id, thread.unread]))
        previousLastAt.current = Object.fromEntries(next.map(thread => [thread.id, thread.lastAt]))
        initialized.current = true
        setThreads(next)

        if (newMessages.length > 0) {
          setPopups(current => {
            const merged = [...current]
            newMessages.forEach(thread => {
              const popupId = `chat-${thread.id}`
              const popupItem: NotificationPopupItem = {
                id: popupId,
                kind: 'chat',
                title: thread.name,
                message: thread.lastMessage || 'Sent you a new message',
                timestamp: thread.lastAt,
                unread: thread.unread,
                actionLabel: 'Open Chat →',
                thread,
              }
              const index = merged.findIndex(item => item.id === popupId)
              if (index >= 0) merged[index] = popupItem
              else merged.push(popupItem)
            })
            return merged.slice(-4)
          })

          playNotificationSound()

          newMessages.slice(0, 3).forEach(thread => {
            const chatRoute = isIndustry
              ? `/industry/chats?workshopId=${encodeURIComponent(thread.id)}&workshopName=${encodeURIComponent(thread.name)}`
              : `/workshop/chats?customerId=${encodeURIComponent(thread.id)}&customerName=${encodeURIComponent(thread.name)}`
            void showNativeBrowserNotification(
              `New message from ${thread.name}`,
              thread.lastMessage || 'Sent you a new message',
              `chat-${thread.id}-${thread.lastAt}`,
              chatRoute,
              () => openChat(thread)
            )
          })
        }
      } catch {
        // retain last known state while offline
      } finally {
        if (!cancelled) {
          timer = window.setTimeout(refresh, document.visibilityState === 'visible' ? 2000 : 8000)
        }
      }
    }

    void refresh()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isAuthenticated, user, isIndustry, location.pathname, playNotificationSound, openChat])

  useEffect(() => {
    if (!popups.length) return
    const timer = window.setTimeout(() => setPopups(current => current.slice(1)), 6000)
    return () => window.clearTimeout(timer)
  }, [popups])

  const value = useMemo(
    () => ({
      threads,
      unreadCount: threads.reduce((total, thread) => total + thread.unread, 0),
      openChat,
      setViewingConversation,
      soundEnabled,
      toggleSound,
      playNotificationSound,
      notificationPermission,
      requestNotificationPermission,
      triggerNotification,
    }),
    [
      threads,
      openChat,
      setViewingConversation,
      soundEnabled,
      toggleSound,
      playNotificationSound,
      notificationPermission,
      requestNotificationPermission,
      triggerNotification,
    ]
  )

  return (
    <ChatNotificationContext.Provider value={value}>
      {children}
      {/* Floating On-Screen Notification Popups (Chat + System Alerts) */}
      <div className="fixed right-4 top-4 z-[90] flex w-[min(23rem,calc(100vw-2rem))] flex-col gap-2.5 pointer-events-none">
        <AnimatePresence>
          {popups.map(popup => (
            <motion.div
              key={`${popup.id}-${popup.timestamp}`}
              role="status"
              initial={{ opacity: 0, x: 40, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={() => {
                if (popup.thread) {
                  openChat(popup.thread)
                } else if (popup.route) {
                  setPopups(current => current.filter(item => item.id !== popup.id))
                  navigate(popup.route)
                } else {
                  setPopups(current => current.filter(item => item.id !== popup.id))
                }
              }}
              className="pointer-events-auto cursor-pointer rounded-2xl border border-sky-300/40 bg-[#121315]/95 p-3.5 text-white shadow-2xl backdrop-blur-xl hover:border-sky-300/80 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#99D6F2] via-[#EFE6FC] to-[#FFB58A] text-[#121315] shadow-md">
                  {popup.kind === 'chat' ? (
                    <MessageCircle size={17} strokeWidth={2.2} />
                  ) : (
                    <BellRing size={17} strokeWidth={2.2} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-extrabold text-white">
                      {popup.title}
                    </p>
                    <span className="shrink-0 font-mono text-[10px] text-sky-300">
                      {formatArrival(popup.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-white/80 leading-relaxed">
                    {popup.message}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    {popup.actionLabel ? (
                      <span className="text-[11px] font-bold text-[#99D6F2] underline underline-offset-2">
                        {popup.actionLabel}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-white/50">
                        <Bell size={11} /> Mistry Gems
                      </span>
                    )}
                    {popup.unread && popup.unread > 1 && (
                      <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[10px] font-bold text-white">
                        {popup.unread} unread
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation()
                    setPopups(current => current.filter(item => item.id !== popup.id))
                  }}
                  className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ChatNotificationContext.Provider>
  )
}

export function useChatNotificationCenter() {
  const context = useContext(ChatNotificationContext)
  if (!context) throw new Error('useChatNotificationCenter must be used within ChatNotificationProvider')
  return context
}

export function ChatSoundButton() {
  const { soundEnabled, toggleSound } = useChatNotificationCenter()
  return (
    <button
      type="button"
      onClick={toggleSound}
      className="rounded-full p-2 text-[var(--mg-muted)] hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)] transition-colors"
      title={soundEnabled ? 'Mute notification sounds' : 'Enable notification sounds'}
      aria-label={soundEnabled ? 'Mute notification sounds' : 'Enable notification sounds'}
    >
      {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
    </button>
  )
}
