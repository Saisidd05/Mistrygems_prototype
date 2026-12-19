import React, { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Briefcase,
  Users,
  ClipboardList,
  FileText,
  BarChart2,
  LogOut,
  Package,
  Receipt,
  Rss,
  MapPin,
  UserCircle,
  Building2,
  MessageCircle,
  Settings,
  HelpCircle,
  MoreHorizontal,
  X,
  type LucideIcon,
} from 'lucide-react'
import { getAccountType, useAuth } from '../../context/AuthContext'
import { useChatNotificationCenter } from '../../context/ChatNotificationContext'
import { cn } from '../../lib/utils'

interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  roles?: string[]
}

const workshopNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/workshop/dashboard', icon: LayoutDashboard },
  { label: 'Industry Feed', path: '/workshop/feed', icon: Rss },
  { label: 'Jobs', path: '/workshop/jobs', icon: Briefcase },
  { label: 'Customers', path: '/workshop/customers', icon: Users },
  { label: 'Quotations', path: '/workshop/quotations', icon: FileText },
  { label: 'Invoices', path: '/workshop/invoices', icon: Receipt },
  { label: 'Inventory', path: '/workshop/inventory', icon: Package },
  { label: 'Reports', path: '/workshop/reports', icon: BarChart2, roles: ['Owner', 'Manager'] },
  { label: 'Industry Chats', path: '/workshop/chats', icon: MessageCircle },
]

const industryNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/industry/dashboard', icon: LayoutDashboard },
  { label: 'My Requirements', path: '/industry/requirements', icon: ClipboardList },
  { label: 'Quotations', path: '/industry/quotations', icon: FileText },
  { label: 'Purchase History', path: '/industry/purchase-history', icon: Receipt },
  { label: 'Delivery Tracking', path: '/industry/delivery-tracking', icon: MapPin },
  { label: 'Registered Workshops', path: '/industry/vendors', icon: Building2 },
  { label: 'Workshop Chats', path: '/industry/chats', icon: MessageCircle },
  { label: 'Company Profile', path: '/industry/company-profile', icon: UserCircle },
]

export function FloatingSidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { unreadCount } = useChatNotificationCenter()
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  const isIndustry = getAccountType(user) === 'industry' || location.pathname.startsWith('/industry')
  const rawItems = isIndustry ? industryNavItems : workshopNavItems
  const navItems = rawItems.filter(item => !item.roles || !user || item.roles.includes(user.role))
  const settingsPath = isIndustry ? '/industry/account-settings' : '/workshop/account-settings'

  const handleLogout = () => {
    setMobileMoreOpen(false)
    logout()
    navigate('/', { replace: true })
  }

  const handleBrandClick = () => {
    navigate(isIndustry ? '/industry/dashboard' : '/workshop/dashboard')
  }

  const mobilePrimaryItems = navItems.slice(0, 4)
  const mobileOverflowItems = navItems.slice(4)

  return (
    <>
      {/* ─── Desktop Floating Pill Sidebar ─────────────────────────────────── */}
      <aside
        aria-label="Main navigation"
        className="hidden lg:flex lg:sticky lg:top-4 lg:ml-4 lg:my-4 lg:h-[calc(100dvh-2rem)] lg:w-[74px] lg:flex-shrink-0 flex-col items-center justify-between rounded-[28px] border border-[var(--mg-border)] bg-[var(--mg-card)] py-4 shadow-shell dark:backdrop-blur-xl z-40"
      >
        {/* Brand Logo */}
        <button
          type="button"
          onClick={handleBrandClick}
          title="Mistry Gems"
          aria-label="Go to dashboard"
          className="group relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B1F4D] p-1.5 shadow-sm ring-1 ring-[#22C3E6]/30 transition-transform hover:scale-105 active:scale-95"
        >
          <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
          <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-full bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-[#22C3E6] dark:text-[#0A1128]">
            Mistry Gems
          </span>
        </button>

        {/* Main Icon Navigation */}
        <nav className="flex flex-1 flex-col items-center justify-center gap-1.5 py-4 overflow-y-auto no-scrollbar">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            const isChat = item.path.endsWith('/chats')

            return (
              <NavLink
                key={item.path}
                to={item.path}
                aria-label={item.label}
                className="group relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--mg-muted)] transition-colors hover:text-[var(--mg-text)]"
              >
                {isActive && (
                  <motion.span
                    layoutId="floating-sidebar-active"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#111111] shadow-md dark:bg-[#22C3E6]"
                  />
                )}
                <Icon
                  size={19}
                  strokeWidth={1.75}
                  className={cn(
                    'relative z-10 transition-colors',
                    isActive ? 'text-white dark:text-[#0A1128]' : 'group-hover:text-[var(--mg-text)]'
                  )}
                />
                {isChat && unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} unread messages`}
                    className="absolute right-1.5 top-1.5 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[9px] font-bold text-white"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}

                {/* Tooltip */}
                <span className="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-full bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-all duration-150 group-hover:opacity-100 dark:bg-[#0F1F4D] dark:text-[#F4F6FB] dark:ring-1 dark:ring-white/15">
                  {item.label}
                </span>
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom Utilities: Settings, Help, Logout, Avatar */}
        <div className="flex flex-col items-center gap-1.5 pt-2 border-t border-[var(--mg-border)]">
          <NavLink
            to={settingsPath}
            aria-label="Account Settings"
            className="group relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--mg-muted)] transition-colors hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)]"
          >
            {location.pathname === settingsPath && (
              <motion.span
                layoutId="floating-sidebar-active"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[#111111] shadow-md dark:bg-[#22C3E6]"
              />
            )}
            <Settings
              size={18}
              strokeWidth={1.75}
              className={cn('relative z-10', location.pathname === settingsPath && 'text-white dark:text-[#0A1128]')}
            />
            <span className="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-full bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-[#0F1F4D]">
              Account Settings
            </span>
          </NavLink>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help & Support"
            className="group relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--mg-muted)] transition-colors hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)]"
          >
            <HelpCircle size={18} strokeWidth={1.75} />
            <span className="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-full bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-[#0F1F4D]">
              Help & Support
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            className="group relative flex h-10 w-10 items-center justify-center rounded-full text-[#EF4444]/80 transition-colors hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
          >
            <LogOut size={18} strokeWidth={1.75} />
            <span className="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-full bg-[#EF4444] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              Logout
            </span>
          </button>

          {/* User Avatar */}
          <button
            type="button"
            onClick={() => navigate(settingsPath)}
            title={user?.name || 'Profile'}
            aria-label="User profile"
            className="mt-1 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#0B1F4D] text-xs font-bold text-white ring-2 ring-[#22C3E6]/40 transition-transform hover:scale-105"
          >
            {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('/')) ? (
              <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
            ) : (
              user?.avatar || user?.name?.slice(0, 2).toUpperCase() || 'MG'
            )}
          </button>
        </div>
      </aside>

      {/* ─── Mobile Native App Bottom Tab Bar (Play Store Ready) ────────────── */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[var(--mg-border-strong)] bg-[var(--mg-card)]/95 px-2 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl lg:hidden"
      >
        {mobilePrimaryItems.map(item => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          const shortLabel = item.label.split(' ')[0]
          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-label={item.label}
              className="flex flex-col items-center justify-center gap-0.5 min-w-[54px] py-0.5"
            >
              <motion.span
                whileTap={{ scale: 0.84 }}
                className="relative flex h-8 w-11 items-center justify-center rounded-full"
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-tab-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#22C3E6]"
                  />
                )}
                <Icon
                  size={17}
                  strokeWidth={1.85}
                  className={cn(
                    'relative z-10 transition-colors',
                    isActive ? 'text-white dark:text-[#0A1128]' : 'text-[var(--mg-muted)]'
                  )}
                />
              </motion.span>
              <span
                className={cn(
                  'text-[10px] font-semibold tracking-tight transition-colors',
                  isActive ? 'text-[var(--mg-text)]' : 'text-[var(--mg-muted)]'
                )}
              >
                {shortLabel}
              </span>
            </NavLink>
          )
        })}

        <motion.button
          type="button"
          whileTap={{ scale: 0.84 }}
          onClick={() => setMobileMoreOpen(true)}
          aria-label="More navigation items"
          className="relative flex flex-col items-center justify-center gap-0.5 min-w-[54px] py-0.5 text-[var(--mg-muted)]"
        >
          <span className="flex h-8 w-11 items-center justify-center rounded-full hover:bg-[var(--mg-surface-secondary)]">
            <MoreHorizontal size={18} strokeWidth={1.85} />
          </span>
          <span className="text-[10px] font-semibold tracking-tight">More</span>
          {unreadCount > 0 && (
            <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-[#EF4444]" />
          )}
        </motion.button>
      </nav>

      {/* Mobile Overflow Sheet */}
      <AnimatePresence>
        {mobileMoreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMoreOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={e => e.stopPropagation()}
              className="w-full rounded-t-[28px] border-t border-[var(--mg-border-strong)] bg-[var(--mg-card)] dark:bg-[#0D1838] p-5 pb-8 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B1F4D] p-1">
                    <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
                  </div>
                  <span className="font-heading text-sm font-bold text-[var(--mg-text)]">More Workspace Pages</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-2 text-[var(--mg-muted)] hover:bg-[var(--mg-surface-secondary)]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {mobileOverflowItems.map(item => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMoreOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-2xl border border-[var(--mg-border)] px-3.5 py-3 text-xs font-semibold transition-colors',
                          isActive
                            ? 'bg-[#111111] text-white dark:bg-[#22C3E6] dark:text-[#0A1128]'
                            : 'bg-[var(--mg-surface)] text-[var(--mg-text)]'
                        )
                      }
                    >
                      <Icon size={16} strokeWidth={1.75} />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  )
                })}
                <NavLink
                  to={settingsPath}
                  onClick={() => setMobileMoreOpen(false)}
                  className="flex items-center gap-2.5 rounded-2xl border border-[var(--mg-border)] bg-[var(--mg-surface)] px-3.5 py-3 text-xs font-semibold text-[var(--mg-text)]"
                >
                  <Settings size={16} strokeWidth={1.75} />
                  <span>Account Settings</span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 rounded-2xl border border-[#EF4444]/25 bg-[#EF4444]/10 px-3.5 py-3 text-xs font-semibold text-[#EF4444]"
                >
                  <LogOut size={16} strokeWidth={1.75} />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onClick={() => setHelpOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="modal-box w-full max-w-md p-6"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-heading text-lg font-bold text-[var(--mg-text)]">Mistry Gems Support</h3>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Close help dialog"
                  className="rounded-full p-1.5 text-[var(--mg-muted)] hover:bg-[var(--mg-surface-secondary)]"
                >
                  <X size={17} />
                </button>
              </div>
              <p className="text-sm text-[var(--mg-muted)] leading-relaxed mb-4">
                Need assistance with CNC job workflows, GST quotations, or industrial buyer onboarding? Reach our Chennai workshop team directly.
              </p>
              <div className="space-y-2 rounded-2xl bg-[var(--mg-surface)] p-4 text-xs text-[var(--mg-text)] border border-[var(--mg-border)]">
                <div><span className="font-semibold text-[var(--mg-muted)]">Address:</span> Agni College of Technology, Thalambur, Navalur, OMR, Chennai 600130</div>
                <div><span className="font-semibold text-[var(--mg-muted)]">Email:</span> support@mistrygems.in</div>
                <div><span className="font-semibold text-[var(--mg-muted)]">Hours:</span> Mon–Sat, 9:00 AM – 7:00 PM IST</div>
              </div>
              <div className="mt-5 flex justify-end">
                <button type="button" onClick={() => setHelpOpen(false)} className="mg-btn-primary">
                  Got it
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
