import React, { useEffect, useRef } from 'react'
import { Bell, BellRing, CalendarClock, CheckCheck, MessageCircle, Wrench, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAccountType, useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import {
  ChatSoundButton,
  inferNotificationPurpose,
  useChatNotificationCenter,
} from '../../context/ChatNotificationContext'

interface Props {
  onClose: () => void
}

export function NotificationPanel({ onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { notifications, markNotificationRead, markAllRead } = useAppData()
  const {
    threads,
    openChat,
    markThreadRead,
    notificationPermission,
    requestNotificationPermission,
    triggerNotification,
  } = useChatNotificationCenter()
  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')
  const chatNotifications = threads.filter(thread => thread.unread > 0)
  const unreadNotifications = notifications.filter(notification => !notification.read)

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose])

  const handleEnablePopups = async () => {
    const result = await requestNotificationPermission()
    if (result === 'granted') {
      triggerNotification({
        purpose: 'System Alert',
        title: 'Notifications Enabled',
        message: 'Mistry Gems pop-ups, job process & delivery alerts, and sound are now active.',
        tag: 'mistry-notif-enabled',
      })
    }
  }

  const handleTestNotification = () => {
    triggerNotification({
      purpose: 'Job Process',
      title: 'CNC Lathe Turning — Sample Alert',
      message: 'Branded notifications for job process, delivery dates, quotes, and chats are working.',
      processStage: 'In Progress',
      deliveryDate: new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      route: isIndustry ? '/industry/requirements' : '/workshop/jobs',
      actionLabel: 'Track Job →',
      tag: `mistry-test-${Date.now()}`,
    })
  }

  const handleNotificationClick = (notification: (typeof unreadNotifications)[number]) => {
    const purpose = notification.purpose || inferNotificationPurpose(notification.title, notification.message)
    markNotificationRead(notification.id)
    if (notification.route) {
      navigate(notification.route)
      onClose()
      return
    }
    if (purpose === 'Chat Message') {
      navigate(isIndustry ? '/industry/chats' : '/workshop/chats')
      onClose()
    } else if (purpose === 'Job Process' || purpose === 'Delivery Update') {
      navigate(isIndustry ? '/industry/requirements' : '/workshop/jobs')
      onClose()
    } else if (purpose === 'Quotation') {
      navigate(isIndustry ? '/industry/quotations' : '/workshop/quotations')
      onClose()
    } else if (purpose === 'Invoice & Billing') {
      navigate(isIndustry ? '/industry/purchase-history' : '/workshop/invoices')
      onClose()
    } else if (purpose === 'Inventory Alert' && !isIndustry) {
      navigate('/workshop/inventory')
      onClose()
    }
  }

  return (
    <div ref={panelRef} className="absolute right-0 top-full z-50 mt-2 w-[21.5rem] overflow-hidden rounded-2xl border border-[#323232]/20 shadow-2xl" style={{ background: 'rgba(239,233,228,0.98)', backdropFilter: 'blur(20px)' }}>
      {/* Branded Header */}
      <div className="flex items-center justify-between border-b border-[#323232]/15 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo-icon.png"
            alt="Mistry Gems"
            className="h-6 w-6 rounded-md object-contain bg-white p-0.5 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <span className="block text-xs font-extrabold tracking-tight text-[#121315] leading-tight">
              Mistry Gems
            </span>
            <span className="block text-[10px] font-medium text-[#5C5753] leading-tight">
              Notifications &amp; Live Alerts
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(unreadNotifications.length > 0 || chatNotifications.length > 0) && (
            <button
              type="button"
              onClick={() => {
                markAllRead()
                chatNotifications.forEach(thread => markThreadRead(thread.id))
              }}
              className="rounded-full px-2 py-1 text-[10px] font-bold text-[#323232] transition-colors hover:bg-[#323232]/10"
              title="Mark all notifications as read"
            >
              Clear all
            </button>
          )}
          <button
            type="button"
            onClick={handleTestNotification}
            className="rounded-full p-1.5 text-[#5C5753] transition-colors hover:bg-[#323232]/10 hover:text-[#323232]"
            title="Test branded notification & sound"
            aria-label="Test notification popup and sound"
          >
            <BellRing size={14} />
          </button>
          <ChatSoundButton />
          <button type="button" onClick={onClose} className="text-[#5C5753] transition-colors hover:text-[#323232]" aria-label="Close notifications"><X size={14} /></button>
        </div>
      </div>

      {notificationPermission === 'default' && (
        <div className="flex items-center justify-between gap-2 border-b border-[#323232]/15 bg-[#323232]/5 px-4 py-2.5">
          <span className="text-[11px] font-medium text-[#323232]">Enable mobile &amp; laptop call pop-ups</span>
          <button
            type="button"
            onClick={() => void handleEnablePopups()}
            className="shrink-0 rounded-full bg-[#121315] px-2.5 py-1 text-[10px] font-bold text-white transition-opacity hover:opacity-90"
          >
            Enable
          </button>
        </div>
      )}

      {notificationPermission === 'denied' && (
        <div className="border-b border-[#323232]/15 bg-amber-500/10 px-4 py-2 text-[11px] text-[#5C5753]">
          Browser pop-ups are blocked. Allow notifications in site settings; in-app pop-ups &amp; sound remain active.
        </div>
      )}

      <div className="max-h-96 overflow-y-auto">
        {unreadNotifications.length === 0 && chatNotifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-[#5C5753]">
            <Bell size={28} className="opacity-40" />
            <p className="text-xs">No new notifications</p>
          </div>
        ) : <>
          {chatNotifications.map(thread => (
            <div
              key={`chat-${thread.id}`}
              role="button"
              tabIndex={0}
              onClick={() => { openChat(thread); onClose() }}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  openChat(thread)
                  onClose()
                }
              }}
              className="block w-full cursor-pointer border-b border-[#323232]/10 bg-[#DDD0C8]/60 px-4 py-3 text-left transition-colors hover:bg-[#323232]/5"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <img src="/logo-icon.png" alt="Mistry Gems" className="h-3.5 w-3.5 rounded object-contain bg-white p-0.5" />
                  <span className="text-[10px] font-extrabold text-[#121315]">Mistry Gems</span>
                  <span className="rounded-full bg-[#121315] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    Chat Message
                  </span>
                </div>
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#0284C7]" aria-label="Unread" />
              </div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#323232]">
                <MessageCircle size={12} className="shrink-0" />
                <span>New message from {thread.name}</span>
              </p>
              <p className="mt-1 truncate text-[11px] text-[#5C5753]">{thread.lastMessage}</p>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#5C5753]">
                <span className="font-semibold text-[#323232] underline underline-offset-2">
                  Open chat · {thread.unread} unread
                </span>
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation()
                    markThreadRead(thread.id)
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#5C5753] transition-colors hover:bg-[#323232]/10 hover:text-[#323232]"
                >
                  <CheckCheck size={12} />
                  <span>Mark as read</span>
                </button>
              </div>
            </div>
          ))}
          {unreadNotifications.map(notification => {
            const purpose = notification.purpose || inferNotificationPurpose(notification.title, notification.message)
            return (
              <div
                key={notification.id}
                role="button"
                tabIndex={0}
                onClick={() => handleNotificationClick(notification)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    handleNotificationClick(notification)
                  }
                }}
                className="block w-full cursor-pointer border-b border-[#323232]/10 bg-[#DDD0C8]/60 px-4 py-3 text-left transition-colors last:border-none hover:bg-[#323232]/5"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <img src="/logo-icon.png" alt="Mistry Gems" className="h-3.5 w-3.5 rounded object-contain bg-white p-0.5" />
                    <span className="text-[10px] font-extrabold text-[#121315]">Mistry Gems</span>
                    <span className="rounded-full bg-[#323232] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      {purpose}
                    </span>
                  </div>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#323232]" aria-label="Unread" />
                </div>
                <p className="text-xs font-semibold text-[#323232]">{notification.title}</p>
                <p className="mt-1 text-[11px] text-[#5C5753]">{notification.message}</p>
                {(notification.processStage || notification.deliveryDate) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {notification.processStage && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#121315]/10 px-2 py-0.5 text-[10px] font-semibold text-[#121315]">
                        <Wrench size={10} />
                        <span>{notification.processStage}</span>
                      </span>
                    )}
                    {notification.deliveryDate && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                        <CalendarClock size={10} />
                        <span>Delivery: {notification.deliveryDate}</span>
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-2 flex items-center gap-2 text-[10px] text-[#5C5753]">
                  <button
                    type="button"
                    onClick={event => {
                      event.stopPropagation()
                      markNotificationRead(notification.id)
                    }}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-[#323232] transition-colors hover:bg-[#323232]/10"
                  >
                    <CheckCheck size={12} />
                    <span>Mark as read</span>
                  </button>
                  <span>· {notification.time}</span>
                </div>
              </div>
            )
          })}
        </>}
      </div>
    </div>
  )
}
