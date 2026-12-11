import React from 'react'
import { cn } from '../../lib/utils'

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
  tilt?: boolean
  glow?: boolean | 'blue' | 'cyan' | 'indigo' | 'emerald' | 'amber' | 'rose'
  onClick?: () => void
  id?: string
}

export function GlassCard({ children, className, hover = true, onClick, id }: GlassCardProps) {
  return (
    <div
      id={id}
      onClick={onClick}
      className={cn(
        'mg-card',
        hover && 'mg-card-interactive',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  )
}

interface StatCardProps {
  label: string
  value: string | number
  icon: React.ReactNode
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  color?: 'blue' | 'cyan' | 'green' | 'amber' | 'violet'
  className?: string
}

export function StatCard({ label, value, icon, sub, trend, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'mg-card mg-card-interactive p-5 flex flex-col gap-3 transition-all duration-200 hover:-translate-y-1',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--mg-surface-secondary)] text-[#0B1F4D] dark:text-[#22C3E6]">
          {icon}
        </div>
        {trend && (
          <span
            className={cn(
              'text-xs font-semibold px-2.5 py-0.5 rounded-full',
              trend === 'up'
                ? 'bg-[var(--mg-success-bg)] text-[var(--mg-success-fg)]'
                : trend === 'down'
                ? 'bg-[var(--mg-danger-bg)] text-[var(--mg-danger-fg)]'
                : 'bg-[var(--mg-surface-secondary)] text-[var(--mg-muted)]'
            )}
          >
            {trend === 'up' ? '↑ Up' : trend === 'down' ? '↓ Down' : '→ Flat'}
          </span>
        )}
      </div>
      <div>
        <p className="font-heading text-2xl font-extrabold text-[var(--mg-text)]">{value}</p>
        <p className="text-xs font-medium text-[var(--mg-muted)] mt-0.5">{label}</p>
        {sub && <p className="text-[11px] text-[var(--mg-muted)] mt-1">{sub}</p>}
      </div>
    </div>
  )
}
