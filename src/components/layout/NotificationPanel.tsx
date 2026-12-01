import React, { useEffect, useRef } from 'react'
import { Bell, CheckCheck, X } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { ChatSoundButton, useChatNotificationCenter } from '../../context/ChatNotificationContext'

interface Props {
  onClose: () => void
}

export function NotificationPanel({ onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const { notifications, markNotificationRead } = useAppData()
  const { threads, openChat } = useChatNotificationCenter()
  const chatNotifications = threads.filter(thread => thread.unread > 0)

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose])

  return (
    <div ref={panelRef} className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#323232]/20 shadow-2xl" style={{ background: 'rgba(239,233,228,0.98)', backdropFilter: 'blur(20px)' }}>
      <div className="flex items-center justify-between border-b border-[#323232]/15 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell size={15} className="text-[#323232]" />
          <span className="text-sm font-semibold text-[#323232]">Notifications</span>
        </div>
        <div className="flex items-center gap-1"><ChatSoundButton /><button type="button" onClick={onClose} className="text-[#5C5753] transition-colors hover:text-[#323232]" aria-label="Close notifications"><X size={14} /></button></div>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 && chatNotifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-[#5C5753]">
            <Bell size={28} className="opacity-40" />
            <p className="text-xs">No new notifications</p>
          </div>
        ) : <>
          {chatNotifications.map(thread => (
            <button key={`chat-${thread.id}`} type="button" onClick={() => { openChat(thread); onClose() }} className="block w-full border-b border-[#323232]/10 bg-[#DDD0C8]/60 px-4 py-3 text-left transition-colors hover:bg-[#323232]/5">
              <div className="flex items-start justify-between gap-3"><p className="text-xs font-semibold text-[#323232]">New message from {thread.name}</p><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#323232]" aria-label="Unread" /></div>
              <p className="mt-1 truncate text-[11px] text-[#5C5753]">{thread.lastMessage}</p>
              <div className="mt-2 text-[10px] text-[#5C5753]">Open chat · {thread.unread} unread</div>
            </button>
          ))}
          {notifications.map(notification => (
          <button
            key={notification.id}
            type="button"
            onClick={() => { if (!notification.read) markNotificationRead(notification.id) }}
            className={`block w-full border-b border-[#323232]/10 px-4 py-3 text-left transition-colors last:border-none hover:bg-[#323232]/5 ${notification.read ? '' : 'bg-[#DDD0C8]/60'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-[#323232]">{notification.title}</p>
              {!notification.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#323232]" aria-label="Unread" />}
            </div>
            <p className="mt-1 text-[11px] text-[#5C5753]">{notification.message}</p>
            <div className="mt-2 flex items-center gap-1 text-[10px] text-[#5C5753]">
              {!notification.read && <CheckCheck size={12} />}
              <span>{notification.read ? 'Read' : 'Mark as read'} · {notification.time}</span>
            </div>
          </button>
          ))}
        </>}
      </div>
    </div>
  )
}
