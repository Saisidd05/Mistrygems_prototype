import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  maxWidth?: 'sm' | 'md' | 'lg'
}

export function Modal({ open, onClose, title, children, maxWidth = 'md' }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const maxWidths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }

  return createPortal(
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={e => {
        if (e.target === overlayRef.current) onClose()
      }}
    >
      <div className={`modal-box w-full ${maxWidths[maxWidth]} max-h-[90dvh] overflow-y-auto p-6`}>
        {title && (
          <div className="mb-4 flex items-center justify-between border-b border-[var(--mg-border)] pb-3.5">
            <h3 className="font-heading text-lg font-extrabold text-[var(--mg-text)]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mg-muted)] transition-colors hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)]"
            >
              <X size={17} strokeWidth={1.75} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  )
}
