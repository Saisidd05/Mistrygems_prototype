import React from 'react'
import { AlertCircle, Inbox } from 'lucide-react'
import { cn } from '../../lib/utils'

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
  variant?: 'empty' | 'error'
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = 'empty',
  className,
}: EmptyStateProps) {
  const isError = variant === 'error'
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--mg-border-strong)] bg-[var(--mg-surface)] px-6 py-12 text-center',
        className
      )}
    >
      <div
        className={cn(
          'mb-4 flex h-12 w-12 items-center justify-center rounded-2xl',
          isError
            ? 'bg-[var(--mg-danger-bg)] text-[#EF4444]'
            : 'bg-[var(--mg-surface-secondary)] text-[#0B1F4D] dark:text-[#22C3E6]'
        )}
      >
        {icon ?? (isError ? <AlertCircle size={22} strokeWidth={1.75} /> : <Inbox size={22} strokeWidth={1.75} />)}
      </div>
      <h3 className="font-heading text-base font-bold text-[var(--mg-text)]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--mg-muted)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
