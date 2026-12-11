import React from 'react'
import { StatusChip } from './StatusChip'
import type { JobStatus, Priority, InvoiceStatus, StockStatus } from '../../lib/data'

type BadgeVariant = JobStatus | Priority | InvoiceStatus | StockStatus | 'Active' | 'Inactive' | 'On Leave'

interface StatusBadgeProps {
  status: BadgeVariant | string
  dot?: boolean
  className?: string
}

export function StatusBadge({ status, dot = true, className }: StatusBadgeProps) {
  return <StatusChip label={String(status)} dot={dot} className={className} />
}
