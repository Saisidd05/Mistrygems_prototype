import React, { useCallback, useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, ArrowLeft, Building2, Clock, RefreshCw } from 'lucide-react'
import { useToast } from '../../components/ui/Toast'
import { useSearchParams } from 'react-router-dom'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Workshop {
  id: string
  name: string
  phone: string
  email: string
}

interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  text: string
  createdAt: string
  isSelf: boolean
}

interface ChatThread {
  workshopId: string
  workshopName: string
  lastMessage: string
  lastAt: string
  unread: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getToken() {
  const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
  return saved ? (JSON.parse(saved)?.token ?? '') : ''
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }
}

function formatTime(value: string) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  if (diff < 86400000) return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase() || name.slice(0, 2).toUpperCase()
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function IndustryChats() {
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const [activeWorkshop, setActiveWorkshop] = useState<Workshop | null>(null)
  const { setViewingConversation, threads: notificationThreads } = useChatNotificationCenter()

  // All workshops this industry user has previously chatted with
  const [workshops, setWorkshops] = useState<Workshop[]>([])
  const [loadingWorkshops, setLoadingWorkshops] = useState(true)

  // Active conversation
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [isOnline, setIsOnline] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Track last message per workshop for preview
  const [lastMessages, setLastMessages] = useState<Record<string, { text: string; at: string }>>({})

  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const isNearBottomRef = useRef(true)

  function checkNearBottom() {
    const el = scrollContainerRef.current
    if (!el) return
    isNearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 150
  }

  function handleInputChange(value: string) {
    setText(value)
    if (!activeWorkshop) return
    if (!typingTimerRef.current) {
      void fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ typingTo: activeWorkshop.id }),
      })
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null
    }, 2000)
  }

  // ── Load all workshops (vendors list) ────────────────────────────────────
  const loadWorkshops = useCallback(async (showLoading = false) => {
    if (showLoading) setLoadingWorkshops(true)
    try {
      const [vendorsRes, threadsRes] = await Promise.all([
        fetch('/api/vendors', { headers: authHeaders() }),
        fetch('/api/chat?threads=1', { headers: authHeaders() }),
      ])
      const vendors: Workshop[] = vendorsRes.ok ? await vendorsRes.json() : []
      const threads: ChatThread[] = threadsRes.ok ? await threadsRes.json() : []
      const safeVendors = Array.isArray(vendors) ? vendors : []
      const safeThreads = Array.isArray(threads) ? threads : []
      const vendorIds = new Set(safeVendors.map(workshop => workshop.id))
      const threadOnlyWorkshops = safeThreads
        .filter(thread => !vendorIds.has(thread.workshopId))
        .map(thread => ({ id: thread.workshopId, name: thread.workshopName || 'Workshop', phone: '', email: '' }))

      setWorkshops([...safeVendors, ...threadOnlyWorkshops])
      setLastMessages(Object.fromEntries(
        safeThreads.map(thread => [thread.workshopId, { text: thread.lastMessage, at: thread.lastAt }])
      ))
    } catch {
      // silent
    } finally {
      if (showLoading) setLoadingWorkshops(false)
    }
  }, [])

  useEffect(() => { void loadWorkshops(true); const timer = window.setInterval(() => void loadWorkshops(false), 3000); return () => window.clearInterval(timer) }, [loadWorkshops])

  useEffect(() => {
    const workshopId = searchParams.get('workshopId')
    if (workshopId) setActiveWorkshop({ id: workshopId, name: searchParams.get('workshopName') || 'Workshop', phone: '', email: '' })
  }, [searchParams])

  // ── Load messages for active workshop ────────────────────────────────────
  useEffect(() => {
    if (!activeWorkshop) return
    let cancelled = false
    let firstRun = true

    async function load() {
      if (firstRun) setLoadingMsgs(true)
      try {
        const res = await fetch(
          `/api/chat?workshopId=${encodeURIComponent(activeWorkshop!.id)}`,
          { headers: authHeaders() }
        )
        if (res.ok && !cancelled) {
          const resData = await res.json()
          const msgs: ChatMessage[] = Array.isArray(resData) ? resData : (resData?.messages ?? [])
          setMessages(msgs)
          if (resData && typeof resData === 'object' && !Array.isArray(resData)) {
            setIsOnline(Boolean(resData.isOnline))
            setIsTyping(Boolean(resData.isTyping))
          }
          if (msgs.length > 0) {
            const last = msgs[msgs.length - 1]
            setLastMessages(prev => ({
              ...prev,
              [activeWorkshop!.id]: { text: last.text, at: last.createdAt },
            }))
          }
        }
      } catch {
        // silent
      } finally {
        if (!cancelled && firstRun) {
          setLoadingMsgs(false)
          firstRun = false
        }
      }
    }

    void load()
    const refreshTimer = window.setInterval(() => void load(), 2000)
    return () => { cancelled = true; window.clearInterval(refreshTimer) }
  }, [activeWorkshop])

  useEffect(() => {
    setViewingConversation(activeWorkshop?.id ?? null)
    return () => setViewingConversation(null)
  }, [activeWorkshop?.id, setViewingConversation])

  // ── Auto-scroll (smart: only if user is near bottom) ────────────────────
  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping])

  // ── Send message ─────────────────────────────────────────────────────────
  async function handleSend() {
    if (!text.trim() || sending || !activeWorkshop) return
    setSending(true)
    const trimmed = text.trim()
    setText('')

    const optimistic: ChatMessage = {
      id: `opt-${Date.now()}`,
      senderId: 'me',
      senderName: 'You',
      text: trimmed,
      createdAt: new Date().toISOString(),
      isSelf: true,
    }
    setMessages(prev => [...prev, optimistic])
    // Force scroll to bottom when user sends a message
    isNearBottomRef.current = true
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    setLastMessages(prev => ({
      ...prev,
      [activeWorkshop.id]: { text: trimmed, at: new Date().toISOString() },
    }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ workshopId: activeWorkshop.id, workshopName: activeWorkshop.name, text: trimmed }),
      })
      if (res.ok) {
        const saved: ChatMessage = await res.json()
        setMessages(prev => prev.map(m => m.id === optimistic.id ? saved : m))
      } else {
        showToast('Failed to send message.', 'error')
      }
    } catch {
      showToast('Network error. Please try again.', 'error')
    } finally {
      setSending(false)
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const sortedWorkshops = [...workshops].sort((a, b) => {
    const aAt = lastMessages[a.id]?.at ?? ''
    const bAt = lastMessages[b.id]?.at ?? ''
    if (aAt && bAt) return bAt.localeCompare(aAt)
    if (aAt) return -1
    if (bAt) return 1
    return 0
  })

  return (
    <div className="p-4 sm:p-6 h-full">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-sora text-highlight">Workshop Chats</h1>
          <p className="text-sm text-glass-dim mt-1">Chat with registered workshops directly.</p>
        </div>
        <button
          onClick={() => void loadWorkshops(true)}
          className="flex items-center gap-1.5 text-xs text-glass-dim hover:text-highlight transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div
        className="flex rounded-2xl overflow-hidden border border-glass/10"
        style={{
          height: 'calc(100vh - 210px)',
          background: 'rgba(247,243,240,0.75)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* ── Left: Workshop list ── */}
        <div
          className={`flex flex-col border-r border-glass/10 ${activeWorkshop ? 'hidden sm:flex' : 'flex'} w-full sm:w-72 flex-shrink-0`}
        >
          <div
            className="flex items-center gap-2 px-4 py-3.5 border-b border-glass/10"
            style={{ background: 'rgba(50,50,50,0.06)' }}
          >
            <Building2 size={15} className="text-[#323232]" />
            <span className="text-sm font-semibold text-highlight">Workshops</span>
            <span className="ml-auto text-xs text-glass-dim">{workshops.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingWorkshops ? (
              <p className="text-center text-xs text-glass-dim py-10">Loading workshops…</p>
            ) : sortedWorkshops.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-glass-dim px-4">
                <Building2 size={36} className="opacity-25" />
                <p className="text-xs text-center">No registered workshops found.</p>
              </div>
            ) : (
              sortedWorkshops.map(ws => {
                const preview = lastMessages[ws.id]
                const isActive = activeWorkshop?.id === ws.id
                const unread = notificationThreads.find(thread => thread.id === ws.id)?.unread || 0
                return (
                  <button
                    key={ws.id}
                    onClick={() => { setActiveWorkshop(ws); setMessages([]) }}
                    className={`w-full flex items-start gap-3 px-4 py-3.5 text-left transition-colors border-b border-glass/10 hover:bg-[#323232]/5 ${isActive ? 'bg-[#323232]/10 border-l-2 border-l-[#323232]' : unread > 0 ? 'bg-[#DDD0C8]/45' : ''}`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#323232] flex items-center justify-center text-xs font-bold text-[#DDD0C8] flex-shrink-0">
                      {initials(ws.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-semibold text-highlight truncate">{ws.name}</p>
                        {preview && (
                          <span className="text-[10px] text-glass-dim flex-shrink-0">{formatTime(preview.at)}</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2"><p className="min-w-0 flex-1 truncate text-[11px] text-glass-dim">{preview ? preview.text : 'Tap to start chatting'}</p>{unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#323232] px-1 text-[9px] font-bold text-[#DDD0C8]">{unread > 9 ? '9+' : unread}</span>}</div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* ── Right: Chat view ── */}
        <div className={`flex-1 flex flex-col min-w-0 ${activeWorkshop ? 'flex' : 'hidden sm:flex'}`}>
          {!activeWorkshop ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-glass-dim">
              <MessageCircle size={52} className="opacity-20" />
              <div className="text-center">
                <p className="text-sm font-medium text-highlight">Select a workshop</p>
                <p className="text-xs mt-1">Choose any workshop from the left to start chatting</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div
                className="flex items-center gap-3 px-4 py-3.5 border-b border-glass/10 flex-shrink-0"
                style={{ background: 'rgba(50,50,50,0.06)' }}
              >
                <button
                  className="sm:hidden p-1 rounded-lg hover:bg-[#323232]/10 transition-colors text-glass-dim hover:text-highlight"
                  onClick={() => setActiveWorkshop(null)}
                  aria-label="Back"
                >
                  <ArrowLeft size={18} />
                </button>

                <div className="w-9 h-9 rounded-xl bg-[#323232] flex items-center justify-center text-xs font-bold text-[#DDD0C8] flex-shrink-0">
                  {initials(activeWorkshop.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-highlight truncate">{activeWorkshop.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-600 animate-pulse' : 'bg-stone-500'}`} />
                    <span className="text-[11px] text-glass-dim">
                      {isTyping ? <span className="text-[#323232] font-medium animate-pulse">typing...</span> : isOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
                {lastMessages[activeWorkshop.id] && (
                  <div className="flex items-center gap-1 text-glass-dim">
                    <Clock size={12} />
                    <span className="text-[11px]">{formatTime(lastMessages[activeWorkshop.id].at)}</span>
                  </div>
                )}
              </div>

              {/* Messages */}
              <div
                ref={scrollContainerRef}
                onScroll={checkNearBottom}
                className="flex-1 overflow-y-auto p-4 space-y-3"
              >
                {loadingMsgs ? (
                  <p className="text-center text-xs text-glass-dim py-10">Loading messages…</p>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-glass-dim">
                    <MessageCircle size={40} className="opacity-25" />
                    <p className="text-xs text-center">
                      No messages yet with <span className="text-highlight">{activeWorkshop.name}</span>.<br />
                      Say hi below!
                    </p>
                  </div>
                ) : (
                  messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}
                    >
                      {!msg.isSelf && (
                        <p className="text-[10px] text-glass-dim mb-1 ml-1">{msg.senderName}</p>
                      )}
                      <div
                        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${msg.isSelf
                          ? 'rounded-br-sm bg-[#323232] text-[#DDD0C8]'
                          : 'rounded-bl-sm bg-white/70 text-[#323232] border border-[#323232]/15'
                          }`}
                      >
                        {msg.text}
                      </div>
                      <p className="text-[10px] text-glass-dim mt-1 mx-1">{formatTime(msg.createdAt)}</p>
                    </div>
                  ))
                )}

                {/* Live typing indicator */}
                {isTyping && (
                  <div className="flex items-center gap-2 text-xs text-[#323232] bg-[#323232]/8 border border-[#323232]/15 rounded-xl px-3 py-1.5 w-fit">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-[#323232] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#323232] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#323232] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span>{activeWorkshop.name} is typing...</span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div
                className="flex items-end gap-2 p-3 border-t border-glass/10 flex-shrink-0"
                style={{ background: 'rgba(221,208,200,0.45)' }}
              >
                <textarea
                  value={text}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={`Message ${activeWorkshop.name}… (Enter to send)`}
                  rows={1}
                  className="flex-1 resize-none rounded-xl px-3.5 py-2.5 text-sm bg-white/60 border border-[#323232]/20 text-[#323232] placeholder:text-glass-dim focus:outline-none focus:border-[#323232]/50 transition-colors max-h-[100px]"
                  style={{ lineHeight: '1.5' }}
                />
                <button
                  onClick={() => void handleSend()}
                  disabled={!text.trim() || sending}
                  className="p-2.5 rounded-xl bg-[#323232] text-[#DDD0C8] disabled:opacity-40 hover:opacity-90 transition-opacity flex-shrink-0"
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
