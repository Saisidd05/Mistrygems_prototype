import React from 'react'
import { motion } from 'framer-motion'
import { Download } from 'lucide-react'
import { cn } from '../../lib/utils'

interface ChartCardProps {
  title: string
  subtitle?: string
  tabs?: string[]
  activeTab?: string
  onTabChange?: (tab: string) => void
  onExportCsv?: () => void
  headerRight?: React.ReactNode
  children: React.ReactNode
  delay?: number
  className?: string
}

export function ChartCard({
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  onExportCsv,
  headerRight,
  children,
  delay = 0.08,
  className,
}: ChartCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mg-card p-5 sm:p-6 flex flex-col gap-5', className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base sm:text-lg font-bold text-[var(--mg-text)]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[var(--mg-muted)]">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabs && tabs.length > 0 && onTabChange && (
            <div className="inline-flex items-center rounded-full bg-[var(--mg-surface-secondary)] p-1 border border-[var(--mg-border)]">
              {tabs.map(tab => {
                const active = activeTab === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onTabChange(tab)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold transition-all',
                      active
                        ? 'bg-[#111111] text-white shadow-sm dark:bg-[#22C3E6] dark:text-[#0A1128]'
                        : 'text-[var(--mg-muted)] hover:text-[var(--mg-text)]'
                    )}
                  >
                    {tab}
                  </button>
                )
              })}
            </div>
          )}

          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="mg-btn-secondary !px-3.5 !py-1.5 !text-xs"
            >
              <Download size={13} strokeWidth={1.75} />
              Export CSV
            </button>
          )}

          {headerRight}
        </div>
      </div>

      <div className="w-full">{children}</div>
    </motion.section>
  )
}
