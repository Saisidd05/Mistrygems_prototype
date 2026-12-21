import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '../components/ui/Toast'
import { useSearchParams } from 'react-router-dom'
import { useChatNotificationCenter } from '../context/ChatNotificationContext'
import { useCall } from '../context/CallContext'
import { ChatTemplate, type ChatAttachment, type ChatContactItem } from '../components/ui/chat-template'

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
  attachment?: ChatAttachment | null
  createdAt: string
  isSelf: boolean
}

function getToken() {
  try {
    const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
    return saved ? (JSON.parse(saved)?.token ?? '') : ''
  } catch {
    return ''
  }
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

export function WorkshopChats() {
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()
  const [activeThread, setActiveThread] = useState<Thread | null>(null)
  const { setViewingConversation, playNotificationSound, triggerNotification } = useChatNotificationCenter()
  const { startCall } = useCall()
  const lastMsgCountRef = useRef<number>(0)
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

  useEffect(() => {
    void loadThreads(true)
    const timer = window.setInterval(() => void loadThreads(false), 1500)
    return () => window.clearInterval(timer)
  }, [loadThreads])

  useEffect(() => {
    const customerId = searchParams.get('customerId')
    if (!customerId) return
    const customerName = searchParams.get('customerName') || 'Industry Customer'
    setActiveThread({ customerId, customerName, lastMessage: '', lastAt: '', unread: 0 })
  }, [searchParams])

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
          if (!firstRun && msgs.length > lastMsgCountRef.current) {
            const latest = msgs[msgs.length - 1]
            if (latest && !latest.isSelf) {
              if (document.hidden) {
                triggerNotification({
                  id: `chat-active-${latest.id}`,
                  title: activeThread!.customerName || 'New message',
                  message: latest.text || 'Sent you a new message',
                  route: `/workshop/chats?customerId=${encodeURIComponent(activeThread!.customerId)}&customerName=${encodeURIComponent(activeThread!.customerName)}`,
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
          setThreads(prev =>
            prev.map(t => (t.customerId === activeThread!.customerId ? { ...t, unread: 0 } : t))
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
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [activeThread, playNotificationSound, triggerNotification])

  useEffect(() => {
    setViewingConversation(activeThread?.customerId ?? null)
    return () => setViewingConversation(null)
  }, [activeThread?.customerId, setViewingConversation])

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping])

  async function handleSend(attachment?: ChatAttachment | null) {
    if ((!text.trim() && !attachment) || sending || !activeThread) return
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

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          receiverId: activeThread.customerId,
          receiverName: activeThread.customerName,
          text: trimmed,
          attachment: attachment ?? null,
        }),
      })
      if (res.ok) {
        const saved: ChatMessage = await res.json()
        setMessages(prev => prev.map(m => (m.id === optimistic.id ? saved : m)))
        setThreads(prev => {
          const exists = prev.some(t => t.customerId === activeThread.customerId)
          if (exists) {
            return prev.map(t =>
              t.customerId === activeThread.customerId
                ? { ...t, lastMessage: previewLabel, lastAt: new Date().toISOString() }
                : t
            )
          }
          return [
            {
              customerId: activeThread.customerId,
              customerName: activeThread.customerName,
              lastMessage: previewLabel,
              lastAt: new Date().toISOString(),
              unread: 0,
            },
            ...prev,
          ]
        })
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

  const hasActiveInThreads = activeThread
    ? threads.some(t => t.customerId === activeThread.customerId)
    : true

  const contacts: ChatContactItem[] = [
    ...(activeThread && !hasActiveInThreads
      ? [
          {
            id: activeThread.customerId,
            name: activeThread.customerName,
            subtitle: 'New conversation',
            lastMessage: activeThread.lastMessage,
            lastAt: activeThread.lastAt,
            unread: 0,
          },
        ]
      : []),
    ...threads.map(t => ({
      id: t.customerId,
      name: t.customerName,
      lastMessage: t.lastMessage,
      lastAt: t.lastAt,
      unread: t.unread,
    })),
  ]

  return (
    <ChatTemplate
      title="Industry Chats"
      subtitle="Messages from industry customers about your workshop."
      contacts={contacts}
      activeContactId={activeThread?.customerId ?? null}
      onSelectContact={contact => {
        const found = threads.find(t => t.customerId === contact.id)
        setActiveThread(
          found ?? {
            customerId: contact.id,
            customerName: contact.name,
            lastMessage: contact.lastMessage ?? '',
            lastAt: contact.lastAt ?? '',
            unread: 0,
          }
        )
      }}
      onBack={() => setActiveThread(null)}
      onRefresh={() => void loadThreads(true)}
      loadingContacts={loadingThreads}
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
      emptyContactsText="No industry conversations yet."
      onAudioCall={
        activeThread
          ? () => startCall({ peerId: activeThread.customerId, peerName: activeThread.customerName, callType: 'audio' })
          : undefined
      }
      onVideoCall={
        activeThread
          ? () => startCall({ peerId: activeThread.customerId, peerName: activeThread.customerName, callType: 'video' })
          : undefined
      }
    />
  )
}
