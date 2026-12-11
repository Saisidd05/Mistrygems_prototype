import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, ChevronDown, Settings } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { getAccountType, useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { NotificationPanel } from './NotificationPanel'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'
import { SearchPill } from './SearchPill'
import { ThemeToggle } from './ThemeToggle'

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  '/workshop/dashboard': { title: 'Dashboard', subtitle: 'Workshop performance & production pipeline' },
  '/workshop/feed': { title: 'Industry Feed', subtitle: 'Live manufacturing RFQs & quotations' },
  '/workshop/jobs': { title: 'Jobs', subtitle: 'Track production orders, priorities & deadlines' },
  '/workshop/customers': { title: 'Customers', subtitle: 'Client directory & lifetime revenue' },
  '/workshop/quotations': { title: 'Quotations', subtitle: 'GST-ready estimates & approvals' },
  '/workshop/invoices': { title: 'Invoices', subtitle: 'Billing records & printable PDFs' },
  '/workshop/inventory': { title: 'Inventory', subtitle: 'Raw materials, tools & stock levels' },
  '/workshop/reports': { title: 'Reports & Analytics', subtitle: 'Revenue trends & job velocity' },
  '/workshop/chats': { title: 'Industry Chats', subtitle: 'Direct messaging with industry buyers' },
  '/workshop/notifications': { title: 'Notifications', subtitle: 'Real-time operational alerts' },
  '/workshop/account-settings': { title: 'Account Settings', subtitle: 'Manage your workshop profile & security' },

  '/industry/dashboard': { title: 'Industry Dashboard', subtitle: 'Procurement & supplier operations' },
  '/industry/requirements': { title: 'My Requirements', subtitle: 'Post & track manufacturing RFQs' },
  '/industry/quotations': { title: 'Quotations', subtitle: 'Compare & approve workshop bids' },
  '/industry/purchase-history': { title: 'Purchase History', subtitle: 'Completed orders & billing' },
  '/industry/delivery-tracking': { title: 'Delivery Tracking', subtitle: 'Dispatch & transit milestones' },
  '/industry/vendors': { title: 'Registered Workshops', subtitle: 'Verified MSME manufacturing partners' },
  '/industry/chats': { title: 'Workshop Chats', subtitle: 'Direct messaging with workshops' },
  '/industry/company-profile': { title: 'Company Profile', subtitle: 'Organization & GST details' },
  '/industry/account-settings': { title: 'Account Settings', subtitle: 'Manage your industry account' },
}

export function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { notifications } = useAppData()
  const { unreadCount: chatUnread } = useChatNotificationCenter()
  const [showProfile, setShowProfile] = useState(false)
  const [showNotifPanel, setShowNotifPanel] = useState(false)

  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')
  const unread = notifications.filter(n => !n.read).length + chatUnread
  const meta = pageMeta[location.pathname] || {
    title: isIndustry ? 'Industry Portal' : 'Mistry Gems',
    subtitle: 'Precision manufacturing workspace',
  }

  const handleLogout = () => {
    setShowProfile(false)
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 pt-4 pb-2 sm:px-8">
      {/* Left: Page Title & Subtitle */}
      <div className="min-w-0">
        <h1 className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-[var(--mg-text)] truncate">
          {meta.title}
        </h1>
        <p className="text-xs text-[var(--mg-muted)] hidden sm:block truncate">
          {meta.subtitle}
        </p>
      </div>

      {/* Right: Search Pill + Theme Toggle + Notifications + Avatar Menu */}
      <div className="flex items-center gap-2.5">
        <SearchPill isIndustry={isIndustry} className="hidden md:block" />

        <ThemeToggle />

        {/* Notification Bell */}
        <div className="relative">
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setShowNotifPanel(s => !s)
              setShowProfile(false)
            }}
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mg-border-strong)] bg-[var(--mg-card)] text-[var(--mg-text)] transition-colors hover:border-[#22C3E6]"
          >
            <Bell size={17} strokeWidth={1.75} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[9px] font-bold text-white shadow-sm">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </motion.button>
          {showNotifPanel && (
            <NotificationPanel onClose={() => setShowNotifPanel(false)} />
          )}
        </div>

        {/* Profile Pill Menu */}
        <div className="relative">
          <button
            type="button"
            id="topbar-profile-btn"
            onClick={() => {
              setShowProfile(s => !s)
              setShowNotifPanel(false)
            }}
            className="flex items-center gap-2 rounded-full border border-[var(--mg-border-strong)] bg-[var(--mg-card)] pl-1.5 pr-3 py-1 transition-all hover:border-[#22C3E6]"
          >
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D] text-xs font-bold text-white ring-1 ring-[#22C3E6]/35">
              {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('/')) ? (
                <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user?.avatar || user?.name?.slice(0, 2).toUpperCase() || 'MG'
              )}
            </div>
            <span className="hidden sm:block text-xs font-semibold text-[var(--mg-text)] max-w-[100px] truncate">
              {user?.name?.split(' ')[0] || 'User'}
            </span>
            <ChevronDown size={13} strokeWidth={1.75} className="hidden sm:block text-[var(--mg-muted)]" />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[20px] border border-[var(--mg-border-strong)] bg-[var(--mg-card)] dark:bg-[#0D1838] p-2 shadow-shell"
              >
                <div className="px-3 py-2 border-b border-[var(--mg-border)]">
                  <p className="text-xs font-bold text-[var(--mg-text)] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[var(--mg-muted)] truncate">
                    {isIndustry ? user?.workshopName || 'Industry Account' : user?.role || 'Workshop Owner'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfile(false)
                    navigate(isIndustry ? '/industry/account-settings' : '/workshop/account-settings')
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--mg-text)] transition-colors hover:bg-[var(--mg-surface-secondary)]"
                >
                  <Settings size={14} strokeWidth={1.75} />
                  Account Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#EF4444] transition-colors hover:bg-[#EF4444]/10"
                >
                  <LogOut size={14} strokeWidth={1.75} />
                  Logout
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
