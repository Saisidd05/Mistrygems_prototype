import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { MessageCircle, Volume2, VolumeX, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAccountType, useAuth } from './AuthContext'

export interface ChatThreadNotification {
  id: string
  name: string
  lastMessage: string
  lastAt: string
  unread: number
}

interface ChatNotificationContextValue {
  threads: ChatThreadNotification[]
  unreadCount: number
  openChat: (thread: ChatThreadNotification) => void
  setViewingConversation: (id: string | null) => void
  soundEnabled: boolean
  toggleSound: () => void
}

const ChatNotificationContext = createContext<ChatNotificationContextValue | undefined>(undefined)

function getToken() {
  try { return JSON.parse(sessionStorage.getItem('mistry-auth') || '{}')?.token || '' } catch { return '' }
}

function formatArrival(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Now'
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export function ChatNotificationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [threads, setThreads] = useState<ChatThreadNotification[]>([])
  const [popups, setPopups] = useState<ChatThreadNotification[]>([])
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mistry-chat-sound') !== 'off')
  const initialized = useRef(false)
  const previousUnread = useRef<Record<string, number>>({})
  const viewingConversation = useRef<string | null>(null)
  const isIndustry = getAccountType(user) === 'industry'

  const openChat = useCallback((thread: ChatThreadNotification) => {
    const path = isIndustry
      ? `/industry/chats?workshopId=${encodeURIComponent(thread.id)}&workshopName=${encodeURIComponent(thread.name)}`
      : `/workshop/chats?customerId=${encodeURIComponent(thread.id)}&customerName=${encodeURIComponent(thread.name)}`
    setPopups(current => current.filter(item => item.id !== thread.id))
    navigate(path)
  }, [isIndustry, navigate])

  const setViewingConversation = useCallback((id: string | null) => { viewingConversation.current = id }, [])

  const toggleSound = useCallback(() => {
    setSoundEnabled(current => {
      localStorage.setItem('mistry-chat-sound', current ? 'off' : 'on')
      return !current
    })
  }, [])

  useEffect(() => {
    initialized.current = false
    previousUnread.current = {}
    setThreads([])
    setPopups([])
  }, [user?.id, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated || !user) return
    let cancelled = false
    let timer: number | undefined

    const refresh = async () => {
      try {
        const response = await fetch('/api/chat?threads=1', { headers: { Authorization: `Bearer ${getToken()}` } })
        if (!response.ok || cancelled) return
        const data = await response.json()
        const next = (Array.isArray(data) ? data : []).map(item => ({
          id: String(isIndustry ? item.workshopId : item.customerId),
          name: String(isIndustry ? item.workshopName : item.customerName),
          lastMessage: String(item.lastMessage || ''),
          lastAt: String(item.lastAt || ''),
          unread: Number(item.unread || 0),
        })).sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()) as ChatThreadNotification[]
        const oldUnread = previousUnread.current
        const newMessages = initialized.current
          ? next.filter(thread => thread.unread > (oldUnread[thread.id] || 0) && viewingConversation.current !== thread.id)
          : next.filter(thread => thread.unread > 0 && viewingConversation.current !== thread.id)
        previousUnread.current = Object.fromEntries(next.map(thread => [thread.id, thread.unread]))
        initialized.current = true
        setThreads(next)
        if (newMessages.length) {
          setPopups(current => {
            const merged = [...current]
            newMessages.forEach(message => {
              const index = merged.findIndex(item => item.id === message.id)
              if (index >= 0) merged[index] = message
              else merged.push(message)
            })
            return merged.slice(-3)
          })
          if (soundEnabled && document.visibilityState === 'visible') {
            try {
              const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
              const audio = AudioContextClass && new AudioContextClass()
              if (audio) { const tone = audio.createOscillator(); const volume = audio.createGain(); tone.frequency.value = 660; volume.gain.setValueAtTime(0.025, audio.currentTime); volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12); tone.connect(volume).connect(audio.destination); tone.start(); tone.stop(audio.currentTime + 0.12) }
            } catch { /* sound is optional */ }
          }
        }
      } catch { /* retain the last known persisted state while offline */ }
      finally {
        if (!cancelled) timer = window.setTimeout(refresh, document.visibilityState === 'visible' ? 3000 : 10000)
      }
    }
    void refresh()
    const onVisibility = () => { if (document.visibilityState === 'visible') void refresh() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); document.removeEventListener('visibilitychange', onVisibility) }
  }, [isAuthenticated, user, isIndustry, location.pathname, soundEnabled])

  useEffect(() => {
    if (!popups.length) return
    const timer = window.setTimeout(() => setPopups(current => current.slice(1)), 5000)
    return () => window.clearTimeout(timer)
  }, [popups])

  const value = useMemo(() => ({
    threads,
    unreadCount: threads.reduce((total, thread) => total + thread.unread, 0),
    openChat,
    setViewingConversation,
    soundEnabled,
    toggleSound,
  }), [threads, openChat, setViewingConversation, soundEnabled, toggleSound])

  return <ChatNotificationContext.Provider value={value}>
    {children}
    <div className="fixed right-4 top-4 z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {popups.map(popup => <div key={popup.id} role="status" className="cursor-pointer rounded-xl border border-[#323232]/20 bg-[#DDD0C8] p-3 shadow-xl transition" onClick={() => openChat(popup)}>
        <div className="flex items-start gap-2">
          <MessageCircle size={17} className="mt-0.5 shrink-0 text-[#323232]" />
          <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-bold text-[#323232]">New message from {popup.name}</p><span className="shrink-0 text-[10px] text-[#323232]/70">{formatArrival(popup.lastAt)}</span></div><p className="mt-1 truncate text-xs text-[#323232]/80">{popup.lastMessage}</p><button type="button" className="mt-2 text-[11px] font-semibold text-[#323232] underline underline-offset-2">Open Chat</button></div>
          <button type="button" onClick={event => { event.stopPropagation(); setPopups(current => current.filter(item => item.id !== popup.id)) }} className="text-[#323232]/70 hover:text-[#323232]" aria-label="Dismiss chat notification"><X size={15} /></button>
        </div>
      </div>)}
    </div>
  </ChatNotificationContext.Provider>
}

export function useChatNotificationCenter() {
  const context = useContext(ChatNotificationContext)
  if (!context) throw new Error('useChatNotificationCenter must be used within ChatNotificationProvider')
  return context
}

export function ChatSoundButton() {
  const { soundEnabled, toggleSound } = useChatNotificationCenter()
  return <button type="button" onClick={toggleSound} className="rounded-lg p-1.5 text-[#5C5753] hover:bg-[#323232]/5 hover:text-[#323232]" title={soundEnabled ? 'Mute chat sounds' : 'Enable chat sounds'} aria-label={soundEnabled ? 'Mute chat sounds' : 'Enable chat sounds'}>{soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
}
