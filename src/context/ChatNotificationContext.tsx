import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarClock, MessageCircle, Volume2, VolumeX, Wrench, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAccountType, useAuth } from './AuthContext'
import { useAppData } from './AppDataContext'
import type { NotificationPurpose } from '../lib/data'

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
  purpose: NotificationPurpose
  title: string
  message: string
  processStage?: string
  deliveryDate?: string
  timestamp: string
  unread?: number
  actionLabel?: string
  thread?: ChatThreadNotification
  route?: string
}

export interface TriggerNotificationOptions {
  id?: string
  purpose?: NotificationPurpose
  title: string
  message: string
  processStage?: string
  deliveryDate?: string
  route?: string
  actionLabel?: string
  tag?: string
  playSound?: boolean
  showBrowserPopup?: boolean
}

export function inferNotificationPurpose(title: string, message = ''): NotificationPurpose {
  const hay = `${title} ${message}`.toLowerCase()
  if (/deliver|dispatch|due|deadline|eta|ship/.test(hay)) return 'Delivery Update'
  if (/job|process|production|stage|quality|machin|lathe/.test(hay)) return 'Job Process'
  if (/quot|rfq|bid|estimate/.test(hay)) return 'Quotation'
  if (/invoice|bill|payment|paid|overdue/.test(hay)) return 'Invoice & Billing'
  if (/stock|inventory|material|reorder/.test(hay)) return 'Inventory Alert'
  if (/call/.test(hay)) return 'Incoming Call'
  if (/chat|message/.test(hay)) return 'Chat Message'
  return 'System Alert'
}

export function getPurposeBadgeClass(purpose: NotificationPurpose): string {
  switch (purpose) {
    case 'Job Process':
      return 'bg-sky-500/20 text-sky-200 border-sky-400/35'
    case 'Delivery Update':
      return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35'
    case 'Quotation':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/35'
    case 'Invoice & Billing':
      return 'bg-purple-500/20 text-purple-200 border-purple-400/35'
    case 'Inventory Alert':
      return 'bg-orange-500/20 text-orange-200 border-orange-400/35'
    case 'Chat Message':
      return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35'
    case 'Incoming Call':
      return 'bg-green-500/20 text-green-200 border-green-400/35'
    default:
      return 'bg-white/15 text-white/85 border-white/20'
  }
}

interface ChatNotificationContextValue {
  threads: ChatThreadNotification[]
  unreadCount: number
  openChat: (thread: ChatThreadNotification) => void
  markThreadRead: (threadId: string) => void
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
  const audioCtxRef = useRef<AudioContext | null>(null)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const rawAudioBytesRef = useRef<ArrayBuffer | null>(null)
  const pendingSoundRef = useRef(false)
  const soundEnabledRef = useRef(soundEnabled)
  soundEnabledRef.current = soundEnabled
  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    return audioCtxRef.current
  }, [])

  const decodeLoadedBuffer = useCallback(async (ctx: AudioContext) => {
    if (audioBufferRef.current || !rawAudioBytesRef.current) return
    try {
      // Slice a copy because decodeAudioData detaches the ArrayBuffer
      const copy = rawAudioBytesRef.current.slice(0)
      audioBufferRef.current = await ctx.decodeAudioData(copy)
    } catch {
      // Will fall back to HTMLAudioElement
    }
  }, [])

  const playSoundNow = useCallback(() => {
    try {
      const ctx = ensureAudioContext()
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {})
        }
        if (ctx.state === 'running' && audioBufferRef.current) {
          const source = ctx.createBufferSource()
          const gain = ctx.createGain()
          gain.gain.value = 0.9
          source.buffer = audioBufferRef.current
          source.connect(gain)
          gain.connect(ctx.destination)
          source.start(0)
          pendingSoundRef.current = false
          return
        }
        if (ctx.state === 'running' && rawAudioBytesRef.current && !audioBufferRef.current) {
          void decodeLoadedBuffer(ctx).then(() => {
            if (!soundEnabledRef.current || !audioBufferRef.current) return
            const source = ctx.createBufferSource()
            const gain = ctx.createGain()
            gain.gain.value = 0.9
            source.buffer = audioBufferRef.current
            source.connect(gain)
            gain.connect(ctx.destination)
            source.start(0)
            pendingSoundRef.current = false
          })
          return
        }
      }

      // Fallback to a fresh HTMLAudioElement (never paused by unlock handlers)
      const audio = new Audio('/notification-sound.mp3')
      audio.volume = 0.9
      void audio.play().then(() => {
        pendingSoundRef.current = false
      }).catch(() => {
        // Blocked by browser autoplay before first gesture — play on next interaction
        pendingSoundRef.current = true
      })
    } catch {
      pendingSoundRef.current = true
    }
  }, [ensureAudioContext, decodeLoadedBuffer])

  // Preload /notification-sound.mp3 and unlock Web Audio on user interaction
  useEffect(() => {
    let active = true
    void fetch('/notification-sound.mp3')
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(bytes => {
        if (!active || !bytes) return
        rawAudioBytesRef.current = bytes
        const ctx = ensureAudioContext()
        if (ctx) void decodeLoadedBuffer(ctx)
      })
      .catch(() => {})

    const unlock = () => {
      const ctx = ensureAudioContext()
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().then(async () => {
          await decodeLoadedBuffer(ctx)
          if (pendingSoundRef.current && soundEnabledRef.current) {
            playSoundNow()
          }
        }).catch(() => {})
      } else if (pendingSoundRef.current && soundEnabledRef.current) {
        playSoundNow()
      }
    }

    window.addEventListener('pointerdown', unlock, { passive: true })
    window.addEventListener('keydown', unlock, { passive: true })
    window.addEventListener('touchstart', unlock, { passive: true })
    return () => {
      active = false
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('touchstart', unlock)
    }
  }, [ensureAudioContext, decodeLoadedBuffer, playSoundNow])

  // Request browser notification permission automatically once authenticated (if not yet decided)
  useEffect(() => {
    if (!isAuthenticated || typeof window === 'undefined' || !('Notification' in window)) return
    setNotificationPermission(Notification.permission)
    if (Notification.permission === 'default') {
      const askOnInteraction = () => {
        if (Notification.permission === 'default') {
          void Notification.requestPermission().then(result => {
            setNotificationPermission(result)
            if (result === 'granted') {
              window.dispatchEvent(new Event('mistry-notif-permission-granted'))
            }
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
      if (result === 'granted') {
        window.dispatchEvent(new Event('mistry-notif-permission-granted'))
      }
      return result
    } catch {
      const current = Notification.permission
      setNotificationPermission(current)
      return current
    }
  }, [])

  const playNotificationSound = useCallback(() => {
    if (!soundEnabledRef.current) return
    playSoundNow()
  }, [playSoundNow])

  const markThreadRead = useCallback((threadId: string) => {
    previousUnread.current[threadId] = 0
    setThreads(current => current.map(item => item.id === threadId ? { ...item, unread: 0 } : item))
    setPopups(current => current.filter(item => item.id !== `chat-${threadId}`))
    const token = getToken()
    if (!token) return
    const query = isIndustry
      ? `workshopId=${encodeURIComponent(threadId)}`
      : `customerId=${encodeURIComponent(threadId)}`
    void fetch(`/api/chat?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {})
  }, [isIndustry])

  const openChat = useCallback((thread: ChatThreadNotification) => {
    const path = isIndustry
      ? `/industry/chats?workshopId=${encodeURIComponent(thread.id)}&workshopName=${encodeURIComponent(thread.name)}`
      : `/workshop/chats?customerId=${encodeURIComponent(thread.id)}&customerName=${encodeURIComponent(thread.name)}`
    previousUnread.current[thread.id] = 0
    setThreads(current => current.map(item => item.id === thread.id ? { ...item, unread: 0 } : item))
    setPopups(current => current.filter(item => item.id !== `chat-${thread.id}`))
    navigate(path)
  }, [isIndustry, navigate])

  const triggerNotification = useCallback((options: TriggerNotificationOptions) => {
    const popupId = options.id || `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const nowIso = new Date().toISOString()
    const purpose = options.purpose || inferNotificationPurpose(options.title, options.message)
    const popupItem: NotificationPopupItem = {
      id: popupId,
      kind: purpose === 'Chat Message' ? 'chat' : 'alert',
      purpose,
      title: options.title,
      message: options.message,
      processStage: options.processStage,
      deliveryDate: options.deliveryDate,
      timestamp: nowIso,
      actionLabel: options.actionLabel || (options.route ? 'View Details →' : undefined),
      route: options.route,
    }

    setPopups(current => [...current.filter(item => item.id !== popupId), popupItem].slice(-4))

    if (options.playSound !== false) {
      playNotificationSound()
    }

    if (options.showBrowserPopup !== false) {
      const details: string[] = [options.title, options.message]
      if (options.processStage) details.push(`Process: ${options.processStage}`)
      if (options.deliveryDate) details.push(`Delivery: ${options.deliveryDate}`)
      void showNativeBrowserNotification(
        `Mistry Gems · ${purpose}`,
        details.filter(Boolean).join(' — '),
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
      soundEnabledRef.current = next
      localStorage.setItem('mistry-chat-sound', next ? 'on' : 'off')
      if (next) {
        playSoundNow()
      }
      return next
    })
  }, [playSoundNow])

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
      const fallbackRoute = isIndustry ? '/industry/notifications' : '/workshop/notifications'
      freshAlerts.slice(0, 3).forEach(alert => {
        const purpose = alert.purpose || inferNotificationPurpose(alert.title, alert.message)
        triggerNotification({
          id: `app-${alert.id}`,
          purpose,
          title: alert.title || 'Operational Update',
          message: alert.message,
          processStage: alert.processStage,
          deliveryDate: alert.deliveryDate,
          route: alert.route || fallbackRoute,
          actionLabel: alert.route ? 'Open →' : 'View Notification →',
          tag: `app-${alert.id}`,
          playSound: false,
        })
      })
      playNotificationSound()
    }
  }, [appNotifications, isAuthenticated, user, isIndustry, triggerNotification, playNotificationSound])

  // Allow any context/page (e.g. AppDataContext, IndustryDataContext) to emit branded notifications
  useEffect(() => {
    const onBrandedEvent = (event: Event) => {
      const detail = (event as CustomEvent<TriggerNotificationOptions>).detail
      if (detail?.title && detail?.message) {
        triggerNotification(detail)
      }
    }
    window.addEventListener('mistry-branded-notification', onBrandedEvent)
    return () => window.removeEventListener('mistry-branded-notification', onBrandedEvent)
  }, [triggerNotification])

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
                purpose: 'Chat Message',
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
              `Mistry Gems · Chat Message`,
              `${thread.name}: ${thread.lastMessage || 'Sent you a new message'}`,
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
      markThreadRead,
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
      markThreadRead,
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
      {/* Branded Mistry Gems Floating Notification Popups */}
      <div className="fixed right-4 top-4 z-[90] flex w-[min(24.5rem,calc(100vw-2rem))] flex-col gap-2.5 pointer-events-none">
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
              className="pointer-events-auto cursor-pointer overflow-hidden rounded-2xl border border-sky-300/40 bg-[#121315]/95 text-white shadow-2xl backdrop-blur-xl hover:border-sky-300/80 transition-colors"
            >
              {/* Brand Header: Logo + Company Name + Purpose Pill */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-3.5 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/logo-icon.png"
                    alt="Mistry Gems"
                    className="h-5 w-5 rounded-md object-contain bg-white/95 p-0.5 shadow-sm shrink-0"
                  />
                  <span className="text-[11px] font-extrabold tracking-wide text-white truncate">
                    Mistry Gems
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0 ${getPurposeBadgeClass(popup.purpose)}`}>
                    {popup.purpose}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] text-sky-300">
                    {formatArrival(popup.timestamp)}
                  </span>
                  <button
                    type="button"
                    onClick={event => {
                      event.stopPropagation()
                      setPopups(current => current.filter(item => item.id !== popup.id))
                    }}
                    className="rounded-full p-0.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                    aria-label="Dismiss notification"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Notification Content */}
              <div className="p-3.5">
                <p className="truncate text-xs font-extrabold text-white">
                  {popup.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-white/80 leading-relaxed">
                  {popup.message}
                </p>

                {(popup.processStage || popup.deliveryDate) && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {popup.processStage && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                        <Wrench size={10} />
                        <span>Process: {popup.processStage}</span>
                      </span>
                    )}
                    {popup.deliveryDate && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        <CalendarClock size={10} />
                        <span>Delivery: {popup.deliveryDate}</span>
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between">
                  {popup.actionLabel ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#99D6F2] underline underline-offset-2">
                      {popup.kind === 'chat' && <MessageCircle size={12} />}
                      {popup.actionLabel}
                    </span>
                  ) : (
                    <span className="text-[10px] text-white/50">Precision Manufacturing OS</span>
                  )}
                  {popup.unread && popup.unread > 1 && (
                    <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[10px] font-bold text-white">
                      {popup.unread} unread
                    </span>
                  )}
                </div>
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
