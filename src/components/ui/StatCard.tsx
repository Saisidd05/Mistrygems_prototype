import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '../../lib/utils'
import { StatusChip, ChipTone } from './StatusChip'

interface StatCardProps {
  title: string
  value: number
  prefix?: string
  suffix?: string
  subtitle?: string
  trend?: string
  trendTone?: ChipTone
  icon?: React.ReactNode
  progressPercent?: number
  delay?: number
  className?: string
  onClick?: () => void
}

export function StatCard({
  title,
  value,
  prefix = '',
  suffix = '',
  subtitle,
  trend,
  trendTone = 'success',
  icon,
  progressPercent,
  delay = 0,
  className,
  onClick,
}: StatCardProps) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    let raf = 0
    const duration = 700
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(value * eased))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])

  const formatted = `${prefix}${display.toLocaleString('en-IN')}${suffix}`

  // Progress ring math
  const radius = 22
  const circumference = 2 * Math.PI * radius
  const clampedPct = progressPercent !== undefined ? Math.max(0, Math.min(100, progressPercent)) : 0
  const dashOffset = circumference * (1 - clampedPct / 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className={cn(
        'mg-card mg-card-interactive p-5 flex flex-col justify-between gap-4',
        onClick && 'cursor-pointer',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--mg-surface-secondary)] text-[#0B1F4D] dark:text-[#22C3E6]">
              {icon}
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-[var(--mg-muted)]">{title}</p>
            <p className="mt-1 font-heading text-2xl sm:text-[28px] font-extrabold tracking-tight text-[var(--mg-text)]">
              {formatted}
            </p>
          </div>
        </div>

        {progressPercent !== undefined ? (
          <div className="relative flex h-14 w-14 flex-shrink-0 items-center justify-center">
            <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="var(--mg-border-strong)"
                strokeWidth="5"
              />
              <motion.circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="#22C3E6"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.9, delay: delay + 0.1, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <span className="absolute text-[11px] font-bold text-[var(--mg-text)]">{Math.round(clampedPct)}%</span>
          </div>
        ) : trend ? (
          <StatusChip label={trend} tone={trendTone} dot={false} />
        ) : null}
      </div>

      {subtitle && (
        <div className="flex items-center justify-between border-t border-[var(--mg-border)] pt-3 text-xs text-[var(--mg-muted)]">
          <span>{subtitle}</span>
          {progressPercent !== undefined && trend && (
            <StatusChip label={trend} tone={trendTone} dot={false} />
          )}
        </div>
      )}
    </motion.div>
  )
}
