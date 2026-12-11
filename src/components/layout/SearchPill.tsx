import React, { useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '../../lib/utils'

interface SearchPillProps {
  isIndustry?: boolean
  className?: string
  placeholder?: string
}

const workshopQuickLinks = [
  { label: 'Dashboard', sub: 'Overview & analytics', path: '/workshop/dashboard' },
  { label: 'Industry Feed', sub: 'Browse requirements & send quotes', path: '/workshop/feed' },
  { label: 'Jobs', sub: 'Manage production orders', path: '/workshop/jobs' },
  { label: 'Customers', sub: 'Client directory & revenue', path: '/workshop/customers' },
  { label: 'Quotations', sub: 'GST quotations & approvals', path: '/workshop/quotations' },
  { label: 'Invoices', sub: 'Billing & PDF invoices', path: '/workshop/invoices' },
  { label: 'Inventory', sub: 'Raw materials & stock levels', path: '/workshop/inventory' },
  { label: 'Reports', sub: 'Revenue & performance charts', path: '/workshop/reports' },
  { label: 'Industry Chats', sub: 'Direct messages with buyers', path: '/workshop/chats' },
  { label: 'Account Settings', sub: 'Profile & workshop details', path: '/workshop/account-settings' },
]

const industryQuickLinks = [
  { label: 'Industry Dashboard', sub: 'Procurement overview', path: '/industry/dashboard' },
  { label: 'My Requirements', sub: 'Post & track RFQs', path: '/industry/requirements' },
  { label: 'Quotations', sub: 'Compare workshop quotes', path: '/industry/quotations' },
  { label: 'Purchase History', sub: 'Past orders & invoices', path: '/industry/purchase-history' },
  { label: 'Registered Workshops', sub: 'Verified MSME partners', path: '/industry/vendors' },
  { label: 'Workshop Chats', sub: 'Direct workshop messaging', path: '/industry/chats' },
  { label: 'Account Settings', sub: 'Company & account settings', path: '/industry/account-settings' },
]

export function SearchPill({ isIndustry = false, className, placeholder = 'Search anything…' }: SearchPillProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const links = isIndustry ? industryQuickLinks : workshopQuickLinks
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return links.slice(0, 5)
    return links.filter(l => l.label.toLowerCase().includes(q) || l.sub.toLowerCase().includes(q))
  }, [query, links])

  const handleSelect = (path: string) => {
    setQuery('')
    setOpen(false)
    navigate(path)
  }

  return (
    <div className={cn('relative w-full max-w-[300px]', className)}>
      <div className="flex items-center rounded-full border border-[var(--mg-border-strong)] bg-[var(--mg-card)] pl-4 pr-1.5 py-1 shadow-card transition-all focus-within:border-[#22C3E6] focus-within:ring-2 focus-within:ring-[#22C3E6]/20">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && results.length > 0) {
              handleSelect(results[0].path)
            }
          }}
          placeholder={placeholder}
          aria-label="Search workspace"
          className="w-full bg-transparent text-sm text-[var(--mg-text)] placeholder:text-[var(--mg-muted)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="mr-1 rounded-full p-1 text-[var(--mg-muted)] hover:text-[var(--mg-text)]"
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (results.length > 0 && query.trim()) handleSelect(results[0].path)
            else inputRef.current?.focus()
          }}
          aria-label="Search"
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[var(--mg-btn-bg)] text-[var(--mg-btn-fg)] transition-transform hover:scale-105 active:scale-95"
        >
          <Search size={14} strokeWidth={2} />
        </button>
      </div>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-full min-w-[260px] overflow-hidden rounded-[20px] border border-[var(--mg-border-strong)] bg-[var(--mg-card)] dark:bg-[#0D1838] p-1.5 shadow-shell">
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--mg-muted)]">
            {query.trim() ? 'Matching Pages' : 'Quick Jump'}
          </div>
          {results.length === 0 ? (
            <div className="px-3 py-3 text-xs text-[var(--mg-muted)]">No matching sections found.</div>
          ) : (
            results.map(item => (
              <button
                key={item.path}
                type="button"
                onMouseDown={() => handleSelect(item.path)}
                className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--mg-surface-secondary)]"
              >
                <span className="text-xs font-semibold text-[var(--mg-text)]">{item.label}</span>
                <span className="text-[11px] text-[var(--mg-muted)]">{item.sub}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
