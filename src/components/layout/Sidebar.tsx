import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Briefcase, Users, ClipboardList, X,
  FileText, BarChart2, LogOut, Package, Receipt, Rss,
  Truck, FileCheck, MapPin, UserCircle, Building2, MessageCircle, Settings
} from 'lucide-react'
import { getAccountType, useAuth } from '../../context/AuthContext'
import { useSidebar } from '../../context/SidebarContext'
import { cn } from '../../lib/utils'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
  badge?: number
  roles?: string[]
}

const workshopNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/workshop/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Industry Feed', path: '/workshop/feed', icon: <Rss size={18} /> },
  { label: 'Jobs', path: '/workshop/jobs', icon: <Briefcase size={18} /> },
  { label: 'Customers', path: '/workshop/customers', icon: <Users size={18} /> },
  { label: 'Quotations', path: '/workshop/quotations', icon: <FileText size={18} /> },
  { label: 'Invoices', path: '/workshop/invoices', icon: <Receipt size={18} /> },
  { label: 'Inventory', path: '/workshop/inventory', icon: <Package size={18} /> },
  { label: 'Reports', path: '/workshop/reports', icon: <BarChart2 size={18} />, roles: ['Owner', 'Manager'] },
  { label: 'Industry Chats', path: '/workshop/chats', icon: <MessageCircle size={18} /> },
]

const industryNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/industry/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'My Requirements', path: '/industry/requirements', icon: <ClipboardList size={18} /> },
  { label: 'Quotations', path: '/industry/quotations', icon: <FileText size={18} /> },
  { label: 'Purchase History', path: '/industry/purchase-history', icon: <Receipt size={18} /> },


  { label: 'Delivery Tracking', path: '/industry/delivery-tracking', icon: <MapPin size={18} /> },
  { label: 'Registered Workshops', path: '/industry/vendors', icon: <Building2 size={18} /> },
  { label: 'Workshop Chats', path: '/industry/chats', icon: <MessageCircle size={18} /> },
  { label: 'Company Profile', path: '/industry/company-profile', icon: <UserCircle size={18} /> },
]

export function Sidebar() {
  const location = useLocation()
  const { collapsed, mobileOpen, closeMobile } = useSidebar()
  const { user, logout } = useAuth()
  const { unreadCount } = useChatNotificationCenter()
  const navigate = useNavigate()

  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')
  const navItems = isIndustry ? industryNavItems : workshopNavItems

  const handleLogout = () => {
    closeMobile()
    logout()
    navigate('/', { replace: true })
  }

  const handleBrandClick = () => {
    closeMobile()
    navigate(isIndustry ? '/industry/dashboard' : '/workshop/dashboard')
  }

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#DDD0C8]/75 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
          aria-label="Close navigation menu"
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 h-[100dvh] w-72 flex-col border-r border-[#C59B27]/25 bg-[#12100E] text-[#E6C27A] transition-all duration-300',
          mobileOpen ? '!flex !translate-x-0 shadow-2xl' : 'hidden -translate-x-full',
          'lg:sticky lg:top-0 lg:flex lg:translate-x-0 lg:w-[264px] lg:flex-shrink-0',
          collapsed && 'lg:w-16'
        )}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={handleBrandClick}
          className={cn('flex w-full items-center gap-3 px-4 py-5 border-b border-glass/10 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent', collapsed && 'justify-center px-2')}
          aria-label={isIndustry ? 'Go to industry dashboard' : 'Go to workshop dashboard'}
        >
          <div className="w-10 h-10 rounded-xl bg-[#06202B]/80 backdrop-blur-md border border-[#7AE2CF]/30 p-1.5 flex items-center justify-center flex-shrink-0 shadow-sm">
            <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-bold font-sora text-[#F5D77F] leading-tight">Mistry Gems</p>
              <p className="text-[10px] text-[#C8A97E]">{isIndustry ? 'Industry Portal' : 'Workflow Platform'}</p>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={closeMobile}
          className="absolute right-3 top-4 rounded-lg p-2 text-glass-dim hover:bg-white/10 hover:text-highlight lg:hidden"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>

        {/* User Info */}
        {!collapsed && user && (
          <div className="px-4 py-3 border-b border-glass/10">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 bg-[#323232] text-[#DDD0C8] overflow-hidden">
                {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('/')) ? (
                  <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user.avatar
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F5D77F] truncate">{user.name}</p>
                <p className="text-[10px] text-[#C8A97E] truncate">{isIndustry ? (user.workshopName || 'Industry Account') : user.role}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto no-scrollbar py-3 px-2 space-y-0.5">
          {navItems.map(item => {
            if (item.roles && user && !item.roles.includes(user.role)) return null
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMobile}
                className={({ isActive }) => cn('sidebar-item', isActive && 'active')}
                title={collapsed ? item.label : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate text-sm">{item.label}</span>}
                {item.path.endsWith('/chats') && unreadCount > 0 && (
                  <span className="ml-auto flex min-w-5 items-center justify-center gap-1 rounded-full bg-[#323232] px-1.5 text-[10px] font-bold leading-5 text-[#DDD0C8]" aria-label={`${unreadCount} unread messages`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DDD0C8]" />{unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Account Settings & Logout */}
        <div className="p-2 border-t border-glass/10 space-y-0.5">
          <NavLink
            to={isIndustry ? '/industry/account-settings' : '/workshop/account-settings'}
            onClick={closeMobile}
            className={({ isActive }) => cn('sidebar-item', isActive && 'active', collapsed && 'justify-center')}
            title={collapsed ? 'Account Settings' : undefined}
          >
            <Settings size={18} className="flex-shrink-0" />
            {!collapsed && <span className="truncate text-sm">Account Settings</span>}
          </NavLink>
          <button
            onClick={handleLogout}
            className={cn('sidebar-item w-full text-red-400/70 hover:text-red-400 hover:bg-red-500/10', collapsed && 'justify-center')}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} className="flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

      </aside>
    </>
  )
}

