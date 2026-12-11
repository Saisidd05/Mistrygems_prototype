import React from 'react'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Layers, IndianRupee, MessageCircle, Info, Send } from 'lucide-react'
import { StatusChip } from './StatusChip'

export interface RequirementCardProps {
  id: string
  status: string
  title: string
  description: string
  poster: string
  postedDate: string
  category: string
  quantity: string
  deliveryDate: string
  budget: string
  material?: string
  certifications?: string
  process?: string
  location?: string
  contact?: string
  onSendQuotation: () => void
  onMoreInfo?: () => void
  onChat?: () => void
  delay?: number
}

export function RequirementCard({
  id,
  status,
  title,
  description,
  poster,
  postedDate,
  category,
  quantity,
  deliveryDate,
  budget,
  material,
  certifications,
  process,
  location,
  contact,
  onSendQuotation,
  onMoreInfo,
  onChat,
  delay = 0,
}: RequirementCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay }}
      whileHover={{ y: -4 }}
      className="mg-card mg-card-interactive p-5 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold text-[#0B1F4D] dark:text-[#22C3E6] bg-[#22C3E6]/10 px-2.5 py-1 rounded-full">
            {id}
          </span>
          <StatusChip label={status} />
        </div>

        <h3 className="mt-3 font-heading text-base font-extrabold text-[var(--mg-text)] leading-snug">
          {title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--mg-muted)] line-clamp-2">
          {description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--mg-muted)]">
          <span className="font-semibold text-[var(--mg-text-secondary)]">{poster}</span>
          <span>•</span>
          <span>{postedDate}</span>
        </div>

        {/* 4 Info Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[var(--mg-surface)] p-2.5 border border-[var(--mg-border)]">
            <div className="flex items-center gap-1 text-[10px] text-[var(--mg-muted)]">
              <Layers size={11} /> Category
            </div>
            <p className="mt-0.5 text-xs font-bold text-[var(--mg-text)] truncate">{category}</p>
          </div>
          <div className="rounded-2xl bg-[var(--mg-surface)] p-2.5 border border-[var(--mg-border)]">
            <div className="text-[10px] text-[var(--mg-muted)]">Quantity</div>
            <p className="mt-0.5 text-xs font-bold text-[var(--mg-text)] truncate">{quantity}</p>
          </div>
          <div className="rounded-2xl bg-[var(--mg-surface)] p-2.5 border border-[var(--mg-border)]">
            <div className="flex items-center gap-1 text-[10px] text-[var(--mg-muted)]">
              <Calendar size={11} /> Delivery
            </div>
            <p className="mt-0.5 text-xs font-bold text-[var(--mg-text)] truncate">{deliveryDate}</p>
          </div>
          <div className="rounded-2xl bg-[var(--mg-surface)] p-2.5 border border-[var(--mg-border)]">
            <div className="flex items-center gap-1 text-[10px] text-[var(--mg-muted)]">
              <IndianRupee size={11} /> Budget
            </div>
            <p className="mt-0.5 text-xs font-bold text-[var(--mg-text)] truncate">{budget}</p>
          </div>
        </div>

        {/* Technical Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
          {material && <span className="rounded-full bg-[var(--mg-surface-secondary)] px-2.5 py-0.5 text-[var(--mg-text-secondary)]">Material: {material}</span>}
          {process && <span className="rounded-full bg-[var(--mg-surface-secondary)] px-2.5 py-0.5 text-[var(--mg-text-secondary)]">{process}</span>}
          {certifications && <span className="rounded-full bg-[#22C3E6]/10 px-2.5 py-0.5 text-[#0B7A94] dark:text-[#22C3E6]">{certifications}</span>}
        </div>

        {(location || contact) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--mg-muted)]">
            {location && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {location}
              </span>
            )}
            {contact && <span>{contact}</span>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--mg-border)]">
        <button
          type="button"
          onClick={onSendQuotation}
          className="mg-btn-primary flex-1 !py-2 !text-xs"
        >
          <Send size={13} strokeWidth={1.75} />
          Send Quotation
        </button>
        {onMoreInfo && (
          <button
            type="button"
            onClick={onMoreInfo}
            aria-label="More info"
            className="mg-btn-secondary !px-3 !py-2 !text-xs"
          >
            <Info size={14} strokeWidth={1.75} />
          </button>
        )}
        {onChat && (
          <button
            type="button"
            onClick={onChat}
            aria-label="Chat with buyer"
            className="mg-btn-secondary !px-3 !py-2 !text-xs"
          >
            <MessageCircle size={14} strokeWidth={1.75} />
          </button>
        )}
      </div>
    </motion.article>
  )
}
