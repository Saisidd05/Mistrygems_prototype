import React, { useCallback, useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, ArrowLeft, Users, Clock } from 'lucide-react'
import { useToast } from '../components/ui/Toast'
import { useSearchParams } from 'react-router-dom'
import { useChatNotificationCenter } from '../context/ChatNotificationContext'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Thread {
  customerId: string
  customerName: string
  lastMessage: string
  lastAt: string
  unread: number
}

interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  text: string
  createdAt: string
  isSelf: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getToken() {
  const saved = sessionStorage.getItem('mistry-auth')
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

function avatar(name: string) {
  return name.slice(0, 2).toUpperCase()
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function WorkshopChats() {
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()
  const [activeThread, setActiveThread] = useState<Thread | null>(null)
  const { setViewingConversation } = useChatNotificationCenter()
  const [threads, setThreads] = useState<Thread[]>([])
  const [loadingThreads, setLoadingThreads] = useState(true)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [isOnline, setIsOnline] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
    if (!activeThread) return
    if (!typingTimerRef.current) {
      void fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ typingTo: activeThread.customerId }),
      })
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null
    }, 2000)
  }

  // ── Load conversation threads ────────────────────────────────────────────
  const loadThreads = useCallback(async (showLoading = false) => {
    if (showLoading) setLoadingThreads(true)
    try {
      const res = await fetch('/api/chat?threads=1', { headers: authHeaders() })
      if (res.ok) {
        const data: Thread[] = await res.json()
        setThreads(Array.isArray(data) ? data : [])
      }
    } catch {
      // silent
    } finally {
      if (showLoading) setLoadingThreads(false)
    }
  }, [])

  useEffect(() => { void loadThreads(true); const timer = window.setInterval(() => void loadThreads(false), 1500); return () => window.clearInterval(timer) }, [loadThreads])

  useEffect(() => {
    const customerId = searchParams.get('customerId')
    if (!customerId) return
    const customerName = searchParams.get('customerName') || 'Industry Customer'
    setActiveThread({ customerId, customerName, lastMessage: '', lastAt: '', unread: 0 })
  }, [searchParams])

  // ── Load messages for active thread ─────────────────────────────────────
  useEffect(() => {
    if (!activeThread) return
    let cancelled = false
    let firstRun = true

    async function load() {
      if (firstRun) setLoadingMsgs(true)
      try {
        const res = await fetch(
          `/api/chat?customerId=${encodeURIComponent(activeThread!.customerId)}`,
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
          // Clear unread badge for this thread
          setThreads(prev =>
            prev.map(t => t.customerId === activeThread!.customerId ? { ...t, unread: 0 } : t)
          )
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
  }, [activeThread])

  useEffect(() => {
    setViewingConversation(activeThread?.customerId ?? null)
    return () => setViewingConversation(null)
  }, [activeThread?.customerId, setViewingConversation])

  // ── Auto-scroll (smart: only if user is near bottom) ────────────────────
  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping])

  // ── Send reply ───────────────────────────────────────────────────────────
  async function handleSend() {
    if (!text.trim() || sending || !activeThread) return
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

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          receiverId: activeThread.customerId,
          receiverName: activeThread.customerName,
          text: trimmed,
        }),
      })
      if (res.ok) {
        const saved: ChatMessage = await res.json()
        setMessages(prev => prev.map(m => m.id === optimistic.id ? saved : m))
        setThreads(prev =>
          prev.map(t =>
            t.customerId === activeThread.customerId
              ? { ...t, lastMessage: trimmed, lastAt: new Date().toISOString() }
              : t
          )
        )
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

  return (
    <div className="p-4 sm:p-6 h-full">
      <div className="mb-5">
        <h1 className="text-2xl font-bold font-sora text-highlight">Industry Chats</h1>
        <p className="text-sm text-glass-dim mt-1">Messages from industry customers about your workshop.</p>
      </div>

      <div
        className="flex rounded-2xl overflow-hidden border border-glass/10"
        style={{
          height: 'calc(100vh - 200px)',
          background: 'rgba(247,243,240,0.75)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* ── Thread list (left panel) ── */}
        <div
          className={`flex flex-col border-r border-glass/10 ${activeThread ? 'hidden sm:flex' : 'flex'} w-full sm:w-72 flex-shrink-0`}
        >
          <div
            className="flex items-center gap-2 px-4 py-3.5 border-b border-glass/10"
            style={{ background: 'rgba(50,50,50,0.06)' }}
          >
            <Users size={16} className="text-[#323232]" />
            <span className="text-sm font-semibold text-highlight">Conversations</span>
            <span className="ml-auto text-xs text-glass-dim">{threads.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingThreads ? (
              <p className="text-center text-xs text-glass-dim py-10">Loading…</p>
            ) : threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-glass-dim px-4">
                <MessageCircle size={36} className="opacity-25" />
                <p className="text-xs text-center">No conversations yet.<br />Industry customers will appear here once they message you.</p>
              </div>
            ) : (
              threads.map(thread => (
                <button
                  key={thread.customerId}
                  onClick={() => setActiveThread(thread)}
                  className={`w-full flex items-start gap-3 px-4 py-3.5 text-left transition-colors border-b border-glass/10 hover:bg-[#323232]/5 ${activeThread?.customerId === thread.customerId ? 'bg-[#323232]/10 border-l-2 border-l-[#323232]' : thread.unread > 0 ? 'bg-[#DDD0C8]/45' : ''}`}
                >
                  <div className="w-9 h-9 rounded-full bg-[#323232] flex items-center justify-center text-xs font-bold text-[#DDD0C8] flex-shrink-0">
                    {avatar(thread.customerName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-highlight truncate">{thread.customerName}</p>
                      <span className="text-[10px] text-glass-dim flex-shrink-0">{formatTime(thread.lastAt)}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-[11px] text-glass-dim truncate">{thread.lastMessage || 'No messages yet'}</p>
                      {thread.unread > 0 && (
                        <span className="ml-2 flex-shrink-0 w-5 h-5 rounded-full bg-[#323232] text-[9px] font-bold flex items-center justify-center text-[#DDD0C8]">
                          {thread.unread > 9 ? '9+' : thread.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="p-3 border-t border-glass/10">
            <button
              onClick={() => void loadThreads(true)}
              className="w-full text-xs text-glass-dim hover:text-highlight transition-colors py-1"
            >
              ↻ Refresh conversations
            </button>
          </div>
        </div>

        {/* ── Chat view (right panel) ── */}
        <div className={`flex-1 flex flex-col ${activeThread ? 'flex' : 'hidden sm:flex'}`}>
          {!activeThread ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-glass-dim">
              <MessageCircle size={48} className="opacity-20" />
              <p className="text-sm text-center">Select a conversation<br />to view messages</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div
                className="flex items-center gap-3 px-4 py-3.5 border-b border-glass/10"
                style={{ background: 'rgba(50,50,50,0.06)' }}
              >
                <button
                  className="sm:hidden p-1 rounded-lg hover:bg-[#323232]/10 transition-colors text-glass-dim hover:text-highlight"
                  onClick={() => setActiveThread(null)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="w-8 h-8 rounded-full bg-[#323232] flex items-center justify-center text-xs font-bold text-[#DDD0C8] flex-shrink-0">
                  {avatar(activeThread.customerName)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-highlight truncate">{activeThread.customerName}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-600 animate-pulse' : 'bg-stone-500'}`} />
                    <span className="text-[11px] text-glass-dim">
                      {isTyping ? <span className="text-[#323232] font-medium animate-pulse">typing...</span> : isOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
                <Clock size={14} className="text-glass-dim" />
                <span className="text-[11px] text-glass-dim">{formatTime(activeThread.lastAt)}</span>
              </div>

              {/* Messages */}
              <div
                ref={scrollContainerRef}
                onScroll={checkNearBottom}
                className="flex-1 overflow-y-auto p-4 space-y-3"
              >
                {loadingMsgs ? (
                  <p className="text-center text-xs text-glass-dim py-8">Loading messages…</p>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-glass-dim">
                    <MessageCircle size={36} className="opacity-25" />
                    <p className="text-xs text-center">No messages yet.<br />Reply below to start the conversation.</p>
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
                    <span>{activeThread.customerName} is typing...</span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div
                className="flex items-end gap-2 p-3 border-t border-glass/10"
                style={{ background: 'rgba(221,208,200,0.45)' }}
              >
                <textarea
                  value={text}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={`Reply to ${activeThread.customerName}… (Enter to send)`}
                  rows={1}
                  className="flex-1 resize-none rounded-xl px-3.5 py-2.5 text-sm bg-white/60 border border-[#323232]/20 text-[#323232] placeholder:text-glass-dim focus:outline-none focus:border-[#323232]/50 transition-colors max-h-[100px]"
                  style={{ lineHeight: '1.5' }}
                />
                <button
                  onClick={() => void handleSend()}
                  disabled={!text.trim() || sending}
                  className="p-2.5 rounded-xl bg-[#323232] text-[#DDD0C8] disabled:opacity-40 hover:opacity-90 transition-opacity flex-shrink-0"
                  aria-label="Send reply"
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
