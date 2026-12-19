import React from 'react'
import { motion } from 'framer-motion'
import { Mail, MessageCircle, Phone, MapPin, Pencil, Trash2 } from 'lucide-react'
import { StatusChip } from './StatusChip'

export interface CustomerCardProps {
  name: string
  company?: string
  status?: string
  email?: string
  phone?: string
  city?: string
  totalJobs: number
  totalRevenue: number
  onChat?: () => void
  onEdit?: () => void
  onDelete?: () => void
  delay?: number
}

export function CustomerCard({
  name,
  company,
  status = 'Active',
  email,
  phone,
  city,
  totalJobs,
  totalRevenue,
  onChat,
  onEdit,
  onDelete,
  delay = 0,
}: CustomerCardProps) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay }}
      whileHover={{ y: -4 }}
      className="mg-card mg-card-interactive p-5 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#0B1F4D] font-heading text-sm font-extrabold text-white ring-1 ring-[#22C3E6]/35">
              {initials || 'CU'}
            </div>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-bold text-[var(--mg-text)] truncate">{name}</h3>
              {company && <p className="text-xs text-[var(--mg-muted)] truncate">{company}</p>}
            </div>
          </div>
          <StatusChip label={status} tone="success" />
        </div>

        <div className="mt-4 space-y-1.5 text-xs text-[var(--mg-text-secondary)]">
          {email && (
            <div className="flex items-center gap-2 truncate">
              <Mail size={13} strokeWidth={1.75} className="text-[var(--mg-muted)] flex-shrink-0" />
              <span className="truncate">{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-center gap-2">
              <Phone size={13} strokeWidth={1.75} className="text-[var(--mg-muted)] flex-shrink-0" />
              <span>{phone}</span>
            </div>
          )}
          {city && (
            <div className="flex items-center gap-2">
              <MapPin size={13} strokeWidth={1.75} className="text-[var(--mg-muted)] flex-shrink-0" />
              <span>{city}</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[var(--mg-surface)] p-3 border border-[var(--mg-border)]">
            <p className="text-[11px] text-[var(--mg-muted)]">Total Jobs</p>
            <p className="mt-0.5 font-heading text-lg font-extrabold text-[var(--mg-text)]">{totalJobs}</p>
          </div>
          <div className="rounded-2xl bg-[var(--mg-surface)] p-3 border border-[var(--mg-border)]">
            <p className="text-[11px] text-[var(--mg-muted)]">Total Revenue</p>
            <p className="mt-0.5 font-heading text-lg font-extrabold text-[var(--mg-text)]">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {(onChat || onEdit || onDelete) && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--mg-border)]">
            <div>
              {onChat && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={onChat}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F4D] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0284C7]"
                >
                  <MessageCircle size={13} strokeWidth={2} />
                  Chat
                </motion.button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--mg-text)] hover:bg-[var(--mg-surface-secondary)] transition-colors"
                >
                  <Pencil size={13} strokeWidth={1.75} />
                  Edit
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                  Delete
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
