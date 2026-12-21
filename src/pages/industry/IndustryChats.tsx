import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '../../components/ui/Toast'
import { useSearchParams } from 'react-router-dom'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'
import { useCall } from '../../context/CallContext'
import { ChatTemplate, type ChatAttachment, type ChatContactItem } from '../../components/ui/chat-template'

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
  attachment?: ChatAttachment | null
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

export function IndustryChats() {
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const [activeWorkshop, setActiveWorkshop] = useState<Workshop | null>(null)
  const { setViewingConversation, threads: notificationThreads, playNotificationSound, triggerNotification } = useChatNotificationCenter()
  const { startCall } = useCall()
  const lastMsgCountRef = useRef<number>(0)

  const [workshops, setWorkshops] = useState<Workshop[]>([])
  const [loadingWorkshops, setLoadingWorkshops] = useState(true)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [isOnline, setIsOnline] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
      setLastMessages(
        Object.fromEntries(safeThreads.map(thread => [thread.workshopId, { text: thread.lastMessage, at: thread.lastAt }]))
      )
    } catch {
      // silent
    } finally {
      if (showLoading) setLoadingWorkshops(false)
    }
  }, [])

  useEffect(() => {
    void loadWorkshops(true)
    const timer = window.setInterval(() => void loadWorkshops(false), 3000)
    return () => window.clearInterval(timer)
  }, [loadWorkshops])

  useEffect(() => {
    const workshopId = searchParams.get('workshopId')
    if (workshopId) {
      setActiveWorkshop({ id: workshopId, name: searchParams.get('workshopName') || 'Workshop', phone: '', email: '' })
    }
  }, [searchParams])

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
          if (!firstRun && msgs.length > lastMsgCountRef.current) {
            const latest = msgs[msgs.length - 1]
            if (latest && !latest.isSelf) {
              if (document.hidden) {
                triggerNotification({
                  id: `chat-active-${latest.id}`,
                  title: activeWorkshop!.name || 'New message',
                  message: latest.text || 'Sent you a new message',
                  route: `/industry/chats?workshopId=${encodeURIComponent(activeWorkshop!.id)}&workshopName=${encodeURIComponent(activeWorkshop!.name)}`,
                  actionLabel: 'Open Chat →',
                  tag: `chat-${latest.id}`,
                })
              } else {
                playNotificationSound()
              }
            }
          }
          lastMsgCountRef.current = msgs.length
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
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [activeWorkshop, playNotificationSound, triggerNotification])

  useEffect(() => {
    setViewingConversation(activeWorkshop?.id ?? null)
    return () => setViewingConversation(null)
  }, [activeWorkshop?.id, setViewingConversation])

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping])

  async function handleSend(attachment?: ChatAttachment | null) {
    if ((!text.trim() && !attachment) || sending || !activeWorkshop) return
    setSending(true)
    const trimmed = text.trim()
    setText('')
    const previewLabel = trimmed || (attachment ? `📎 ${attachment.name}` : '')

    const optimistic: ChatMessage = {
      id: `opt-${Date.now()}`,
      senderId: 'me',
      senderName: 'You',
      text: trimmed,
      attachment: attachment ?? null,
      createdAt: new Date().toISOString(),
      isSelf: true,
    }
    setMessages(prev => [...prev, optimistic])
    isNearBottomRef.current = true
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    setLastMessages(prev => ({
      ...prev,
      [activeWorkshop.id]: { text: previewLabel, at: new Date().toISOString() },
    }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          workshopId: activeWorkshop.id,
          workshopName: activeWorkshop.name,
          text: trimmed,
          attachment: attachment ?? null,
        }),
      })
      if (res.ok) {
        const saved: ChatMessage = await res.json()
        setMessages(prev => prev.map(m => (m.id === optimistic.id ? saved : m)))
      } else {
        const errBody = await res.json().catch(() => ({}))
        showToast(errBody.error || 'Failed to send message.', 'error')
      }
    } catch {
      showToast('Network error. Please try again.', 'error')
    } finally {
      setSending(false)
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

  const hasActiveWorkshop = activeWorkshop
    ? sortedWorkshops.some(w => w.id === activeWorkshop.id)
    : true

  const contacts: ChatContactItem[] = [
    ...(activeWorkshop && !hasActiveWorkshop
      ? [
          {
            id: activeWorkshop.id,
            name: activeWorkshop.name,
            subtitle: activeWorkshop.phone || activeWorkshop.email || 'New conversation',
            lastMessage: lastMessages[activeWorkshop.id]?.text,
            lastAt: lastMessages[activeWorkshop.id]?.at,
            unread: 0,
          },
        ]
      : []),
    ...sortedWorkshops.map(w => {
      const notif = notificationThreads.find(t => t.id === w.id)
      return {
        id: w.id,
        name: w.name,
        subtitle: w.phone || w.email || 'Registered Workshop',
        lastMessage: lastMessages[w.id]?.text,
        lastAt: lastMessages[w.id]?.at,
        unread: notif?.unread ?? 0,
      }
    }),
  ]

  return (
    <ChatTemplate
      title="Workshop Chats"
      subtitle="Chat directly with verified manufacturing workshops."
      contacts={contacts}
      activeContactId={activeWorkshop?.id ?? null}
      onSelectContact={contact => {
        const found = workshops.find(w => w.id === contact.id)
        setActiveWorkshop(found ?? { id: contact.id, name: contact.name, phone: '', email: '' })
      }}
      onBack={() => setActiveWorkshop(null)}
      onRefresh={() => void loadWorkshops(true)}
      loadingContacts={loadingWorkshops}
      messages={messages}
      loadingMessages={loadingMsgs}
      isOnline={isOnline}
      isTyping={isTyping}
      messageText={text}
      onMessageChange={handleInputChange}
      onSend={(attachment) => void handleSend(attachment)}
      sending={sending}
      formatTime={formatTime}
      scrollContainerRef={scrollContainerRef}
      bottomRef={bottomRef}
      onScrollMessages={checkNearBottom}
      emptyContactsText="No workshops available to chat with yet."
      onAudioCall={
        activeWorkshop
          ? () => startCall({ peerId: activeWorkshop.id, peerName: activeWorkshop.name, callType: 'audio' })
          : undefined
      }
      onVideoCall={
        activeWorkshop
          ? () => startCall({ peerId: activeWorkshop.id, peerName: activeWorkshop.name, callType: 'video' })
          : undefined
      }
    />
  )
}
