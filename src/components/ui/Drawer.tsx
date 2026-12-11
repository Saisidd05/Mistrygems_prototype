import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  widthClass?: string
  children: React.ReactNode
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-lg',
  children,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className={cn(
              'relative z-10 flex h-full w-full flex-col border-l border-[var(--mg-border-strong)] bg-[var(--mg-card)] dark:bg-[#0D1838] shadow-2xl',
              widthClass
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--mg-border)] px-6 py-5">
              <div>
                <h3 className="font-heading text-lg font-extrabold text-[var(--mg-text)]">{title}</h3>
                {subtitle && <p className="mt-0.5 text-xs text-[var(--mg-muted)]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--mg-border)] text-[var(--mg-muted)] transition-colors hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)]"
              >
                <X size={17} strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
