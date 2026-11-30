import React from 'react'
import { cn } from '../../lib/utils'
import type { JobStatus, Priority, InvoiceStatus, StockStatus } from '../../lib/data'

type BadgeVariant = JobStatus | Priority | InvoiceStatus | StockStatus | 'Active' | 'Inactive' | 'On Leave'

const config: Record<string, { label?: string; classes: string }> = {
  // Job Status
  'New': { classes: 'bg-stone-500/15 text-stone-700 border-stone-500/25' },
  'Quoted': { classes: 'bg-stone-700/15 text-stone-800 border-stone-700/25' },
  'Approved': { classes: 'bg-[#323232]/12 text-[#323232] border-[#323232]/25' },
  'Procuring': { classes: 'bg-amber-700/12 text-amber-800 border-amber-700/25' },
  'In Progress': { classes: 'bg-[#323232] text-[#DDD0C8] border-[#323232]' },
  'Quality Check': { classes: 'bg-[#4A4A4A]/15 text-[#323232] border-[#4A4A4A]/30' },
  'Completed': { classes: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/25' },
  'Invoiced': { classes: 'bg-[#323232]/15 text-[#323232] border-[#323232]/30' },
  // Priority
  'High': { classes: 'bg-red-700/12 text-red-800 border-red-700/25' },
  'Medium': { classes: 'bg-amber-700/12 text-amber-800 border-amber-700/25' },
  'Low': { classes: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/25' },
  // Invoice
  'Draft': { classes: 'bg-stone-500/15 text-stone-700 border-stone-500/25' },
  'Sent': { classes: 'bg-[#323232]/12 text-[#323232] border-[#323232]/25' },
  'Paid': { classes: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/25' },
  'Overdue': { classes: 'bg-red-700/12 text-red-800 border-red-700/25' },
  // Stock
  'OK': { classes: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/25' },
  'Low Stock': { classes: 'bg-amber-700/12 text-amber-800 border-amber-700/25' },
  'Out of Stock': { classes: 'bg-red-700/12 text-red-800 border-red-700/25' },
  // Employee
  'Active': { classes: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/25' },
  'Inactive': { classes: 'bg-stone-500/15 text-stone-700 border-stone-500/25' },
  'On Leave': { classes: 'bg-amber-700/12 text-amber-800 border-amber-700/25' },
}

interface StatusBadgeProps {
  status: BadgeVariant | string
  dot?: boolean
  className?: string
}

export function StatusBadge({ status, dot = false, className }: StatusBadgeProps) {
  const style = config[status] || { classes: 'bg-glass/20 text-glass border-glass/20' }

  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border',
      style.classes,
      className
    )}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />}
      {status}
    </span>
  )
}
