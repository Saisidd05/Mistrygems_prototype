import React from 'react'
import { cn } from '../../lib/utils'

export type ChipTone = 'success' | 'warning' | 'danger' | 'info' | 'cyan' | 'neutral'

interface StatusChipProps {
  label: string
  tone?: ChipTone
  dot?: boolean
  className?: string
}

const toneStyles: Record<ChipTone, string> = {
  success: 'bg-[var(--mg-success-bg)] text-[var(--mg-success-fg)]',
  warning: 'bg-[var(--mg-warning-bg)] text-[var(--mg-warning-fg)]',
  danger: 'bg-[var(--mg-danger-bg)] text-[var(--mg-danger-fg)]',
  info: 'bg-[var(--mg-info-bg)] text-[var(--mg-info-fg)]',
  cyan: 'bg-[#22C3E6]/15 text-[#0B7A94] dark:text-[#22C3E6]',
  neutral: 'bg-[var(--mg-surface-secondary)] text-[var(--mg-text-secondary)]',
}

const dotStyles: Record<ChipTone, string> = {
  success: 'bg-[#10B981]',
  warning: 'bg-[#F59E0B]',
  danger: 'bg-[#EF4444]',
  info: 'bg-[#3B82F6]',
  cyan: 'bg-[#22C3E6]',
  neutral: 'bg-[#8A8A85]',
}

export function getToneForStatus(value: string): ChipTone {
  const v = value.toLowerCase()
  if (['completed', 'paid', 'approved', 'accepted', 'active', 'in stock', 'verified', 'delivered'].some(k => v.includes(k))) return 'success'
  if (['in progress', 'pending', 'quoted', 'medium', 'low stock', 'open', 'processing'].some(k => v.includes(k))) return 'warning'
  if (['cancelled', 'rejected', 'overdue', 'high', 'urgent', 'out of stock', 'critical'].some(k => v.includes(k))) return 'danger'
  if (['dispatched', 'review', 'draft', 'low', 'new'].some(k => v.includes(k))) return 'info'
  return 'neutral'
}

export function StatusChip({ label, tone, dot = true, className }: StatusChipProps) {
  const resolvedTone = tone ?? getToneForStatus(label)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        toneStyles[resolvedTone],
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full flex-shrink-0', dotStyles[resolvedTone])} />}
      {label}
    </span>
  )
}
