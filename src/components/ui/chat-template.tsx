"use client"

import React, { useMemo, useState } from "react"
import {
  ArrowLeft,
  ListFilter,
  MessageCircle,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  Send,
  Smile,
  Video,
} from "lucide-react"
import { cn } from "../../lib/utils"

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
  onSend: () => void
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
    return messages.filter((m) => m.text.toLowerCase().includes(q))
  }, [messages, inChatSearch])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      onSend()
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
                          "rounded-2xl px-4 py-2.5 text-sm shadow-md leading-relaxed",
                          msg.isSelf
                            ? "rounded-br-sm bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] text-white border border-sky-300/40"
                            : "rounded-bl-sm bg-[#2D1B10]/90 text-white border border-amber-200/20 backdrop-blur-md"
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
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

              {/* Sticky Input Bar */}
              <div className="flex items-center gap-2 border-t border-white/15 bg-black/30 px-3 py-3 backdrop-blur-md">
                <button
                  type="button"
                  aria-label="Emoji"
                  onClick={() => onMessageChange(messageText + " 👍")}
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/15 transition-colors"
                >
                  <Smile size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Attach"
                  className="hidden sm:flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/15 transition-colors"
                >
                  <Paperclip size={17} />
                </button>
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => onMessageChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  className="flex-1 rounded-full border border-white/25 bg-black/25 px-4 py-2.5 text-sm text-white placeholder:text-white/65 focus:border-sky-300 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!messageText.trim() || sending}
                  onClick={onSend}
                  aria-label="Send message"
                  className="mg-btn-primary !h-10 !w-10 !p-0 flex-shrink-0 disabled:opacity-45"
                >
                  <Send size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChatTemplate
