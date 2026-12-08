import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, LogOut, ChevronDown, Sun, Moon } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { getAccountType, useAuth } from '../../context/AuthContext'
import { useSidebar } from '../../context/SidebarContext'
import { useAppData } from '../../context/AppDataContext'
import { NotificationPanel } from './NotificationPanel'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'

const pageNames: Record<string, string> = {
  // Workshop routes
  '/workshop/dashboard': 'Dashboard',
  '/workshop/feed': 'Industry Feed',
  '/workshop/jobs': 'Job Management',
  '/workshop/customers': 'Customers',
  '/workshop/quotations': 'Quotations',
  '/workshop/invoices': 'Invoices',
  '/workshop/inventory': 'Inventory',
  '/workshop/reports': 'Reports & Analytics',
  '/workshop/notifications': 'Notifications',
  '/workshop/account-settings': 'Account Settings',

  // Industry routes
  '/industry/dashboard': 'Industry Dashboard',
  '/industry/requirements': 'My Requirements',
  '/industry/quotations': 'Quotations',
  '/industry/purchase-history': 'Purchase History',
  '/industry/purchase-orders': 'Purchase History',
  '/industry/production-tracking': 'Production Tracking',
  '/industry/quality-check': 'Quality Check Status',
  '/industry/delivery-tracking': 'Delivery Tracking',
  '/industry/vendors': 'Registered Workshops',
  '/industry/chats': 'Workshop Chats',
  '/industry/notifications': 'Notifications',
  '/industry/company-profile': 'Company Profile',
  '/industry/account-settings': 'Account Settings',
  '/industry/settings': 'Settings',
}

export function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { toggle } = useSidebar()
  const { notifications } = useAppData()
  const { unreadCount: chatUnread } = useChatNotificationCenter()
  const [showProfile, setShowProfile] = useState(false)
  const [showNotifPanel, setShowNotifPanel] = useState(false)

  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')
  const unread = notifications.filter(n => !n.read).length + chatUnread
  const pageName = pageNames[location.pathname] || (isIndustry ? 'Industry Portal' : 'Mistry Gems')

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-5 py-3 gap-4 bg-[#3A2314]/95 backdrop-blur-xl border-b border-[#C59B27]/35 text-[#F5D77F]">
      {/* Left: Menu + Page Name */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggle}
          className="p-2 rounded-xl text-[#E6C27A] hover:text-[#F5D77F] hover:bg-white/10 transition-all lg:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-sm font-bold font-sora text-[#F5D77F]">{pageName}</h1>
          <p className="text-[10px] text-[#E6C27A] hidden sm:block">{isIndustry ? 'Industry Procurement Workspace' : 'Mistry Gems Platform'}</p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl text-glass-dim hover:text-highlight hover:bg-black/5 dark:hover:bg-white/10 transition-all"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setShowNotifPanel(s => !s); setShowProfile(false) }}
            className="relative p-2 rounded-xl text-[#E6C27A] hover:text-[#F5D77F] hover:bg-white/10 transition-all"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#C59B27] px-1 text-center text-[9px] font-bold leading-4 text-[#12100E]">{unread > 99 ? '99+' : unread}</span>}
          </button>
          {showNotifPanel && (
            <NotificationPanel onClose={() => setShowNotifPanel(false)} />
          )}
        </div>

        {/* Profile */}
        <div className="relative" onMouseLeave={() => setShowProfile(false)}>
          <button
            onClick={() => setShowProfile(s => !s)}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-white/5 transition-all"
            id="topbar-profile-btn"
          >
            <div
              className="w-7 h-7 rounded-lg bg-[#12100E] border border-[#C59B27]/50 flex items-center justify-center text-xs font-bold text-[#F5D77F] overflow-hidden"
              style={{ animation: 'goldenRingMove 2.2s linear infinite' }}
            >
              {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('/')) ? (
                <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                user?.avatar || 'U'
              )}
            </div>
            <span className="text-xs font-medium text-[#F5D77F] hidden sm:block">{user?.name?.split(' ')[0]}</span>
            <ChevronDown size={12} className="text-[#E6C27A] hidden sm:block" />
          </button>

          {showProfile && (
            <div className="absolute right-0 top-full w-48 rounded-xl border border-[#323232] bg-[#323232] p-1 shadow-xl z-50">
              <div className="px-3 py-2 border-b border-[#DDD0C8]/20">
                <p className="text-xs font-semibold text-[#DDD0C8]">{user?.name}</p>
                <p className="text-[10px] text-[#DDD0C8]/75">{isIndustry ? (user?.workshopName || 'Industry Account') : user?.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 w-full px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-all mt-1"
              >
                <LogOut size={13} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
