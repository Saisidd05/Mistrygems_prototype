"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  Download,
  FileCode2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  ListFilter,
  MessageCircle,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  Send,
  Smile,
  Video,
  X,
} from "lucide-react"
import { cn } from "../../lib/utils"

export interface ChatAttachment {
  name: string
  type: string
  size: number
  dataUrl: string
}

const EMOJI_CATEGORIES: Record<string, string[]> = {
  Smile: [
    "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃",
    "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "☺️", "😚",
    "😋", "😛", "😜", "🤪", "😝", "🤗", "🤭", "🫡", "😎", "🥳",
  ],
  Feelings: [
    "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵",
    "🥶", "😱", "😨", "😰", "😥", "😓", "🤔", "🤨", "😐", "😑",
    "😶", "🙄", "😬", "😮", "😲", "🥱", "😴", "🤒", "🤕", "🤢",
  ],
  Likes: [
    "👍", "👎", "👏", "🙌", "🫶", "🤝", "🙏", "💪", "✌️", "🤞",
    "🤟", "🤘", "👌", "🤌", "🤏", "🤙", "👋", "🤚", "🖐️", "✋",
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🔥", "✨", "💯", "🎉",
  ],
  Work: [
    "⚙️", "🔧", "🛠️", "🔩", "🏭", "📦", "🚚", "📋", "📄", "📐",
    "📏", "💼", "💰", "🧾", "✅", "⏳", "🔔", "📞", "💻", "📊",
    "🚀", "🎯", "🏆", "⭐", "💡", "📌", "📎", "🗓️", "⚠️", "❓",
  ],
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export interface ChatContactItem {
  id: string
  name: string
  subtitle?: string
  lastMessage?: string
  lastAt?: string
  unread?: number
}

export interface ChatBubbleMessage {
  id: string
  senderName: string
  text: string
  attachment?: ChatAttachment | null
  createdAt: string
  isSelf: boolean
}

export interface ChatTemplateProps {
  title: string
  subtitle: string
  contacts: ChatContactItem[]
  activeContactId: string | null
  onSelectContact: (contact: ChatContactItem) => void
  onBack?: () => void
  onRefresh?: () => void
  loadingContacts?: boolean
  messages: ChatBubbleMessage[]
  loadingMessages?: boolean
  isOnline?: boolean
  isTyping?: boolean
  messageText: string
  onMessageChange: (val: string) => void
  onSend: (attachment?: ChatAttachment | null) => void
  sending?: boolean
  formatTime: (iso: string) => string
  scrollContainerRef: React.RefObject<HTMLDivElement>
  bottomRef: React.RefObject<HTMLDivElement>
  onScrollMessages?: () => void
  emptyContactsText?: string
  onAudioCall?: () => void
  onVideoCall?: () => void
}

function getInitials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || name.slice(0, 2).toUpperCase()
  )
}

export function ChatTemplate({
  title,
  subtitle,
  contacts,
  activeContactId,
  onSelectContact,
  onBack,
  onRefresh,
  loadingContacts = false,
  messages,
  loadingMessages = false,
  isOnline = false,
  isTyping = false,
  messageText,
  onMessageChange,
  onSend,
  sending = false,
  formatTime,
  scrollContainerRef,
  bottomRef,
  onScrollMessages,
  emptyContactsText = "No conversations yet.",
  onAudioCall,
  onVideoCall,
}: ChatTemplateProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [inChatSearch, setInChatSearch] = useState("")
  const [showInChatSearch, setShowInChatSearch] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [emojiTab, setEmojiTab] = useState<keyof typeof EMOJI_CATEGORIES>("Smile")
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(null)
  const [attachmentError, setAttachmentError] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<ChatAttachment | null>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)
  const attachMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showEmojiPicker && !showAttachMenu) return
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (showEmojiPicker && emojiPickerRef.current && !emojiPickerRef.current.contains(target)) {
        setShowEmojiPicker(false)
      }
      if (showAttachMenu && attachMenuRef.current && !attachMenuRef.current.contains(target)) {
        setShowAttachMenu(false)
      }
    }
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowEmojiPicker(false)
        setShowAttachMenu(false)
      }
    }
    document.addEventListener("mousedown", onOutside)
    window.addEventListener("keydown", onEsc)
    return () => {
      document.removeEventListener("mousedown", onOutside)
      window.removeEventListener("keydown", onEsc)
    }
  }, [showEmojiPicker, showAttachMenu])

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    setShowAttachMenu(false)
    if (!file) return
    setAttachmentError(null)
    if (file.size > 2.5 * 1024 * 1024) {
      setAttachmentError("File is too large. Maximum attachment size is 2.5 MB.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingAttachment({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: reader.result,
        })
      }
    }
    reader.onerror = () => {
      setAttachmentError("Could not read the selected file.")
    }
    reader.readAsDataURL(file)
  }

  const triggerSend = () => {
    if ((!messageText.trim() && !pendingAttachment) || sending) return
    const attachmentToSend = pendingAttachment
    setPendingAttachment(null)
    setAttachmentError(null)
    setShowEmojiPicker(false)
    setShowAttachMenu(false)
    onSend(attachmentToSend)
  }

  const activeContact = useMemo(
    () => contacts.find((c) => c.id === activeContactId) ?? null,
    [contacts, activeContactId]
  )

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return contacts.filter((c) => {
      if (unreadOnly && !(c.unread && c.unread > 0)) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.lastMessage || "").toLowerCase().includes(q)
      )
    })
  }, [contacts, searchQuery, unreadOnly])

  const visibleMessages = useMemo(() => {
    const q = inChatSearch.trim().toLowerCase()
    if (!q) return messages
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        (m.attachment?.name || "").toLowerCase().includes(q)
    )
  }, [messages, inChatSearch])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      triggerSend()
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="page-title">{title}</h2>
        <p className="page-subtitle">{subtitle}</p>
      </div>

      {/* Main Two-Pane Chat Container — Sky Blue to Warm Gradient Brown */}
      <div
        className="flex overflow-hidden rounded-[26px] border border-sky-300/35 shadow-2xl"
        style={{
          height: "calc(100vh - 205px)",
          minHeight: "520px",
          background:
            "linear-gradient(135deg, #0EA5E9 0%, #38BDF8 24%, #6D4529 66%, #3A2112 100%)",
        }}
      >
        {/* ── Left Panel: Conversations List ── */}
        <div
          className={cn(
            "flex flex-col border-r border-white/20 bg-black/25 backdrop-blur-md",
            activeContact ? "hidden md:flex" : "flex",
            "w-full md:w-[320px] flex-shrink-0"
          )}
        >
          {/* Left Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-white/15">
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-extrabold text-white">
                Chats
              </span>
              <span className="rounded-full bg-sky-400/30 px-2 py-0.5 text-[11px] font-bold text-white border border-sky-200/30">
                {contacts.length}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setUnreadOnly((u) => !u)}
                title={unreadOnly ? "Show all chats" : "Filter unread"}
                aria-label="Filter unread conversations"
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                  unreadOnly
                    ? "bg-sky-400 text-[#0B1F4D]"
                    : "text-white/85 hover:bg-white/15"
                )}
              >
                <ListFilter size={16} />
              </button>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  title="Refresh conversations"
                  aria-label="Refresh conversations"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 transition-colors"
                >
                  <RefreshCw size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Search Input */}
          <div className="p-3 border-b border-white/10">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/75"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or start chat..."
                className="w-full rounded-full border border-white/25 bg-black/25 pl-9 pr-4 py-2 text-xs text-white placeholder:text-white/65 focus:border-sky-300 focus:outline-none"
              />
            </div>
          </div>

          {/* Contact List */}
          <div className="flex-1 overflow-y-auto no-scrollbar p-2 space-y-1">
            {loadingContacts ? (
              <div className="py-12 text-center text-xs text-white/80">
                Loading conversations…
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-white/75">
                <MessageCircle size={28} className="mb-2 opacity-70" />
                <p className="text-xs">{emptyContactsText}</p>
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const isSelected = contact.id === activeContactId
                return (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => onSelectContact(contact)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-all",
                      isSelected
                        ? "bg-gradient-to-r from-white via-white/95 to-sky-50/90 border border-white shadow-md"
                        : "bg-gradient-to-r from-white/85 via-white/75 to-white/60 hover:from-white hover:to-white/85 border border-white/40"
                    )}
                  >
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#111111] to-[#4E2F1B] text-xs font-extrabold text-white ring-2 ring-black/10">
                      {getInitials(contact.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-extrabold text-[#111111]">
                          {contact.name}
                        </span>
                        {contact.lastAt && (
                          <span className="flex-shrink-0 text-[10px] font-semibold text-[#4A4A52]">
                            {formatTime(contact.lastAt)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[#3A3A40]">
                          {contact.lastMessage || contact.subtitle || "Start a conversation"}
                        </p>
                        {Boolean(contact.unread && contact.unread > 0) && (
                          <span className="flex h-5 min-w-[20px] flex-shrink-0 items-center justify-center rounded-full bg-[#111111] px-1.5 text-[10px] font-extrabold text-white">
                            {contact.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* ── Right Panel: Active Chat Window ── */}
        <div
          className={cn(
            "flex flex-1 flex-col min-w-0 bg-black/15 backdrop-blur-sm",
            !activeContact ? "hidden md:flex" : "flex"
          )}
        >
          {!activeContact ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-white">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 border border-white/25 shadow-lg">
                <MessageCircle size={30} className="text-sky-200" />
              </div>
              <h3 className="font-heading text-lg font-extrabold text-white">
                Select a conversation
              </h3>
              <p className="mt-1 max-w-xs text-xs text-white/80">
                Choose a contact from the left panel to view messages and chat in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-black/25 px-4 py-3.5 backdrop-blur-md">
                <div className="flex items-center gap-3 min-w-0">
                  {onBack && (
                    <button
                      type="button"
                      onClick={onBack}
                      aria-label="Back to conversations"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15 md:hidden"
                    >
                      <ArrowLeft size={18} />
                    </button>
                  )}
                  <div className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-[#4E2F1B] text-xs font-extrabold text-white ring-2 ring-white/30">
                    {getInitials(activeContact.name)}
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#3A2112]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="inline-block max-w-full truncate rounded-full bg-gradient-to-r from-white via-white/95 to-sky-100/90 px-3 py-0.5 font-heading text-sm font-extrabold text-[#111111] shadow-sm">
                      {activeContact.name}
                    </h3>
                    <p className="mt-0.5 pl-1 text-[11px] text-sky-100/90">
                      {isTyping ? "Typing…" : isOnline ? "Online" : "Active in Mistry Gems"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Search messages"
                    onClick={() => setShowInChatSearch((s) => !s)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/85 hover:bg-white/15 transition-colors"
                  >
                    <Search size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Voice call"
                    title="Audio call"
                    onClick={onAudioCall}
                    disabled={!onAudioCall}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-emerald-300 transition-colors disabled:opacity-40"
                  >
                    <Phone size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Video call"
                    title="Video call"
                    onClick={onVideoCall}
                    disabled={!onVideoCall}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-sky-300 transition-colors disabled:opacity-40"
                  >
                    <Video size={16} />
                  </button>
                </div>
              </div>

              {showInChatSearch && (
                <div className="border-b border-white/15 bg-black/20 px-4 py-2">
                  <input
                    type="text"
                    value={inChatSearch}
                    onChange={(e) => setInChatSearch(e.target.value)}
                    placeholder="Search within this conversation..."
                    className="w-full rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-sky-300 focus:outline-none"
                  />
                </div>
              )}

              {/* Messages Feed */}
              <div
                ref={scrollContainerRef}
                onScroll={onScrollMessages}
                className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
              >
                {loadingMessages ? (
                  <div className="py-12 text-center text-xs text-white/80">
                    Loading messages…
                  </div>
                ) : visibleMessages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-white/80">
                    No messages yet. Say hello to start the conversation!
                  </div>
                ) : (
                  visibleMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col max-w-[80%]",
                        msg.isSelf ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-2.5 text-sm shadow-md leading-relaxed space-y-2",
                          msg.isSelf
                            ? "rounded-br-sm bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] text-white border border-sky-300/40"
                            : "rounded-bl-sm bg-[#2D1B10]/90 text-white border border-amber-200/20 backdrop-blur-md"
                        )}
                      >
                        {msg.attachment && (
                          msg.attachment.type.startsWith("image/") ? (
                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewImage(msg.attachment!)}
                                className="block overflow-hidden rounded-xl border border-white/20 bg-black/20"
                              >
                                <img
                                  src={msg.attachment.dataUrl}
                                  alt={msg.attachment.name}
                                  className="max-h-56 w-auto max-w-full object-contain"
                                />
                              </button>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-white/85">
                                <span className="truncate">{msg.attachment.name}</span>
                                <a
                                  href={msg.attachment.dataUrl}
                                  download={msg.attachment.name}
                                  className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-black/40"
                                >
                                  <Download size={11} />
                                  <span>Save</span>
                                </a>
                              </div>
                            </div>
                          ) : (
                            <a
                              href={msg.attachment.dataUrl}
                              download={msg.attachment.name}
                              className="flex items-center gap-2.5 rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-white transition-colors hover:bg-black/40"
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                                <FileText size={17} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-white">
                                  {msg.attachment.name}
                                </p>
                                <p className="text-[10px] text-white/70">
                                  {formatFileSize(msg.attachment.size)}
                                </p>
                              </div>
                              <Download size={15} className="shrink-0 text-white/85" />
                            </a>
                          )
                        )}
                        {msg.text && (
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        )}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-white/75">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  ))
                )}
                {isTyping && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-xs text-sky-200">
                    <span>Typing…</span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Attachment Preview / Error Strip */}
              <AnimatePresence>
                {(pendingAttachment || attachmentError) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.18 }}
                    className="border-t border-white/15 bg-black/40 px-4 py-2 backdrop-blur-md"
                  >
                    {attachmentError && (
                      <p className="text-xs text-red-200">{attachmentError}</p>
                    )}
                    {pendingAttachment && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-white">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {pendingAttachment.type.startsWith("image/") ? (
                            <img
                              src={pendingAttachment.dataUrl}
                              alt={pendingAttachment.name}
                              className="h-10 w-10 rounded-lg object-cover border border-white/20 shrink-0"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
                              <FileText size={18} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{pendingAttachment.name}</p>
                            <p className="text-[10px] text-white/70">{formatFileSize(pendingAttachment.size)}</p>
                          </div>
                        </div>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          onClick={() => setPendingAttachment(null)}
                          aria-label="Remove attachment"
                          className="rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white"
                        >
                          <X size={15} />
                        </motion.button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sticky Input Bar */}
              <div className="relative flex items-center gap-2 border-t border-white/15 bg-black/30 px-3 py-3 backdrop-blur-md">
                {/* Emoji Picker Popover */}
                <div ref={emojiPickerRef} className="relative">
                  <motion.button
                    type="button"
                    aria-label="Emoji"
                    title="Choose emoji"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.82, rotate: -14 }}
                    onClick={() => {
                      setShowAttachMenu(false)
                      setShowEmojiPicker((s) => !s)
                    }}
                    className={cn(
                      "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-colors",
                      showEmojiPicker
                        ? "bg-amber-400/25 text-amber-200 ring-2 ring-amber-300/50"
                        : "text-white/85 hover:bg-white/15"
                    )}
                  >
                    <Smile size={19} />
                  </motion.button>

                  <AnimatePresence>
                    {showEmojiPicker && (
                      <motion.div
                        initial={{ opacity: 0, y: 14, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.92 }}
                        transition={{ type: "spring", stiffness: 420, damping: 28 }}
                        className="absolute bottom-12 left-0 z-50 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-white/20 bg-[#141519]/95 p-3 text-white shadow-2xl backdrop-blur-xl"
                      >
                        <div className="mb-2 flex items-center gap-1 border-b border-white/10 pb-2 overflow-x-auto">
                          {(Object.keys(EMOJI_CATEGORIES) as Array<keyof typeof EMOJI_CATEGORIES>).map(
                            (cat) => (
                              <motion.button
                                key={cat}
                                type="button"
                                whileTap={{ scale: 0.92 }}
                                onClick={() => setEmojiTab(cat)}
                                className={cn(
                                  "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap",
                                  emojiTab === cat
                                    ? "bg-sky-500 text-white shadow-sm"
                                    : "text-white/70 hover:bg-white/10 hover:text-white"
                                )}
                              >
                                {cat}
                              </motion.button>
                            )
                          )}
                        </div>
                        <div className="grid max-h-52 grid-cols-6 gap-1 overflow-y-auto pr-0.5">
                          {EMOJI_CATEGORIES[emojiTab].map((emoji) => (
                            <motion.button
                              key={emoji}
                              type="button"
                              whileHover={{ scale: 1.22 }}
                              whileTap={{ scale: 0.8 }}
                              onClick={() => onMessageChange(messageText + emoji)}
                              className="flex h-10 items-center justify-center rounded-xl text-xl hover:bg-white/15"
                            >
                              {emoji}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Animated Attachment Menu Popover (uses native <label> for 100% reliable file picker) */}
                <div ref={attachMenuRef} className="relative">
                  <motion.button
                    type="button"
                    aria-label="Attach file"
                    title="Attach image, PDF, or drawing"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.82, rotate: 20 }}
                    onClick={() => {
                      setShowEmojiPicker(false)
                      setShowAttachMenu((s) => !s)
                    }}
                    className={cn(
                      "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-colors",
                      showAttachMenu || pendingAttachment
                        ? "bg-sky-500/30 text-sky-200 ring-2 ring-sky-300/50"
                        : "text-white/85 hover:bg-white/15"
                    )}
                  >
                    <Paperclip size={18} />
                  </motion.button>

                  <AnimatePresence>
                    {showAttachMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 14, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.92 }}
                        transition={{ type: "spring", stiffness: 420, damping: 28 }}
                        className="absolute bottom-12 left-0 z-50 w-56 rounded-2xl border border-white/20 bg-[#141519]/95 p-2 text-white shadow-2xl backdrop-blur-xl"
                      >
                        <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                          Attach to chat (max 2.5 MB)
                        </p>
                        <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 active:scale-95">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/20 text-sky-300">
                            <ImageIcon size={15} />
                          </span>
                          <span>Photo / Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelected}
                            className="sr-only"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 active:scale-95">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                            <FileText size={15} />
                          </span>
                          <span>Document / PDF</span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                            onChange={handleFileSelected}
                            className="sr-only"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 active:scale-95">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                            <FileCode2 size={15} />
                          </span>
                          <span>CAD / Drawing / ZIP</span>
                          <input
                            type="file"
                            accept=".dwg,.dxf,.step,.stp,.iges,.igs,.zip"
                            onChange={handleFileSelected}
                            className="sr-only"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 active:scale-95">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-500/20 text-purple-300">
                            <FolderOpen size={15} />
                          </span>
                          <span>Any File</span>
                          <input
                            type="file"
                            onChange={handleFileSelected}
                            className="sr-only"
                          />
                        </label>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => onMessageChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={pendingAttachment ? "Add a caption (optional)..." : "Type a message..."}
                  className="flex-1 rounded-full border border-white/25 bg-black/25 px-4 py-2.5 text-sm text-white placeholder:text-white/65 focus:border-sky-300 focus:outline-none"
                />
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.86 }}
                  disabled={(!messageText.trim() && !pendingAttachment) || sending}
                  onClick={triggerSend}
                  aria-label="Send message"
                  className="mg-btn-primary !h-10 !w-10 !p-0 flex-shrink-0 disabled:opacity-45"
                >
                  <Send size={16} />
                </motion.button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Full-size Image Attachment Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-white/20 bg-[#121315] p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1 text-white">
              <span className="truncate text-xs font-semibold">{previewImage.name}</span>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage.dataUrl}
                  download={previewImage.name}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25"
                >
                  <Download size={13} />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="rounded-full p-1 text-white/70 hover:bg-white/15 hover:text-white"
                  aria-label="Close preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <img
              src={previewImage.dataUrl}
              alt={previewImage.name}
              className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default ChatTemplate
