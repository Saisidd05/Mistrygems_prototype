import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2, CalendarDays, ClipboardList, FileText, IndianRupee,
  MapPin, Package, RefreshCw, Send, MessageCircle, Info, Download, ChevronLeft, ChevronRight, ZoomIn, ZoomOut
} from 'lucide-react'
import { GlassCard } from '../components/ui/GlassCard'
import { GlowButton } from '../components/ui/GlowButton'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { useChatNotificationCenter } from '../context/ChatNotificationContext'
import { formatCurrency } from '../lib/utils'

interface FeedRequirement {
  id: string
  jobTitle: string
  description: string
  category: string
  materialSpecification: string
  manufacturingProcess: string
  quantity: number
  unit: string
  certifications: string
  deliveryDate: string
  deliveryLocation: string
  budget?: number
  notes?: string
  drawingFile?: string
  technicalFile?: string
  referenceImages?: string[]
  images?: string[]
  status: 'Open' | 'Closed' | 'Matched' | 'In Production'
  createdAt: string
  companyName?: string
  customerId?: string
  customerName?: string
}

interface SubmittedQuotation { id: string; requirementTitle: string; grandTotal: number; status: 'Pending' | 'Accepted' | 'Rejected'; createdAt: string }

function getToken() {
  const saved = sessionStorage.getItem('mistry-auth')
  return saved ? JSON.parse(saved)?.token || '' : ''
}

function formatDate(value: string) {
  if (!value) return 'Not specified'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN')
}

function formatBudget(value?: number) {
  if (!value) return 'Budget not shared'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

function attachmentMimeType(file: string) {
  const dataMime = file.match(/^data:([^;,]+)/i)?.[1]
  if (dataMime) return dataMime
  const raw = file.replace(/\s/g, '')
  if (raw.startsWith('JVBER')) return 'application/pdf'
  if (raw.startsWith('iVBOR')) return 'image/png'
  if (raw.startsWith('/9j/')) return 'image/jpeg'
  if (raw.startsWith('R0lGOD')) return 'image/gif'
  if (raw.startsWith('UklGR')) return 'image/webp'
  if (raw.startsWith('UEsDB')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return 'application/octet-stream'
}

function attachmentSource(file: string) {
  if (/^(data:|blob:|https?:\/\/|\/)/i.test(file)) return file
  return `data:${attachmentMimeType(file)};base64,${file.replace(/\s/g, '')}`
}

function isImageAttachment(file: string) {
  return attachmentMimeType(file).startsWith('image/') || /\.(avif|gif|jpe?g|png|svg|webp)(?:$|[?#])/i.test(file)
}

function referenceImages(requirement: FeedRequirement) {
  const files = [
    requirement.drawingFile,
    requirement.technicalFile,
    ...(Array.isArray(requirement.referenceImages) ? requirement.referenceImages : []),
    ...(Array.isArray(requirement.images) ? requirement.images : []),
  ].filter((file): file is string => typeof file === 'string' && file.trim().length > 0 && isImageAttachment(file))
  return [...new Set(files)]
}

function attachmentExtension(mimeType: string) {
  const extensions: Record<string, string> = {
    'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
    'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  }
  return extensions[mimeType] || 'bin'
}

async function downloadAttachment(file: string, label: string) {
  try {
    const response = await fetch(attachmentSource(file))
    if (!response.ok) throw new Error('Unable to fetch attachment')
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'attachment'}.${attachmentExtension(blob.type || attachmentMimeType(file))}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch {
    window.open(attachmentSource(file), '_blank', 'noopener,noreferrer')
  }
}

function AttachmentAction({ file, label, onPreview }: { file: string; label: string; onPreview: (file: string, label: string) => void }) {
  const open = () => isImageAttachment(file) ? onPreview(attachmentSource(file), label) : void downloadAttachment(file, label)
  return <button type="button" onClick={open} className="glass-badge"><FileText size={12} /> {label}</button>
}

// ── Quotation Submit Modal ─────────────────────────────────────────────────
interface QuoteModalProps {
  requirement: FeedRequirement
  onClose: () => void
}

function QuoteModal({ requirement, onClose }: QuoteModalProps) {
  const { showToast } = useToast()
  const [description, setDescription] = useState(requirement.jobTitle)
  const [quantity, setQuantity] = useState(requirement.quantity)
  const [unitCost, setUnitCost] = useState(0)
  const [gstRate, setGstRate] = useState(18)
  const [deliveryDays, setDeliveryDays] = useState(0)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const subtotal = quantity * unitCost
  const gstAmount = (subtotal * gstRate) / 100
  const grandTotal = subtotal + gstAmount

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (unitCost <= 0) {
      showToast('Please enter a valid unit price.', 'warning')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ requirementId: requirement.id, description, quantity, unitCost, gstRate, deliveryDays, notes }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to submit quotation.')
      showToast(
        body.emailSent
          ? 'Quotation submitted and the industry was notified by email.'
          : 'Quotation submitted successfully. The industry can review it in their portal.',
        'success',
      )
      onClose()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-1">
      {/* Requirement info */}
      <div className="p-3 rounded-xl bg-white/5 border border-glass/10 space-y-1">
        <p className="text-[10px] text-glass-dim uppercase tracking-wider">Requirement</p>
        <p className="text-sm font-bold text-highlight font-sora">{requirement.jobTitle}</p>
        <p className="text-[11px] text-glass-dim">{requirement.companyName || 'Industry Account'} · {requirement.category}</p>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs text-glass-dim mb-1">Scope of Work / Description</label>
        <textarea
          className="glass-input resize-none text-xs"
          rows={2}
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-glass-dim mb-1">Quantity (Units)</label>
          <input type="number" className="glass-input text-xs" min={1} value={quantity} onChange={e => setQuantity(Number(e.target.value))} required />
        </div>
        <div>
          <label className="block text-xs text-glass-dim mb-1">Unit Price (₹)</label>
          <input type="number" className="glass-input text-xs" min={1} value={unitCost || ''} placeholder="0" onChange={e => setUnitCost(Number(e.target.value))} required />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-glass-dim mb-1">GST Rate (%)</label>
          <select className="glass-select text-xs" value={gstRate} onChange={e => setGstRate(Number(e.target.value))}>
            <option value={5}>5% – Job Work Special</option>
            <option value={12}>12% – Standard Job Work</option>
            <option value={18}>18% – General Manufacturing</option>
            <option value={28}>28% – Specialized Goods</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-glass-dim mb-1">Delivery Days</label>
          <input type="number" className="glass-input text-xs" min={1} value={deliveryDays || ''} placeholder="e.g. 14" onChange={e => setDeliveryDays(Number(e.target.value))} />
        </div>
      </div>

      {/* Live Total */}
      {unitCost > 0 && (
        <div className="rounded-xl bg-white/5 border border-glass/10 p-3 space-y-1.5 text-xs">
          <div className="flex justify-between text-glass-dim">
            <span>Subtotal ({quantity} × ₹{unitCost})</span>
            <span className="font-mono">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-glass-dim">
            <span>GST ({gstRate}%)</span>
            <span className="font-mono">{formatCurrency(gstAmount)}</span>
          </div>
          <div className="flex justify-between font-bold text-highlight border-t border-glass/10 pt-1.5">
            <span>Grand Total</span>
            <span className="font-mono text-emerald-400">{formatCurrency(grandTotal)}</span>
          </div>
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="block text-xs text-glass-dim mb-1">Additional Notes (Optional)</label>
        <textarea className="glass-input resize-none text-xs" rows={2} placeholder="Capacity, certifications, past experience..." value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      <div className="flex gap-3 justify-end pt-1">
        <GlowButton type="button" variant="outline" size="sm" onClick={onClose}>Cancel</GlowButton>
        <GlowButton type="submit" size="sm" loading={loading} icon={<Send size={14} />}>
          Submit Quotation
        </GlowButton>
      </div>
    </form>
  )
}

// ── Main Feed Component ────────────────────────────────────────────────────
export function Feed() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { triggerNotification } = useChatNotificationCenter()
  const [requirements, setRequirements] = useState<FeedRequirement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quoting, setQuoting] = useState<FeedRequirement | null>(null)
  const [details, setDetails] = useState<FeedRequirement | null>(null)
  const [attachmentPreview, setAttachmentPreview] = useState<{ files: string[]; index: number; label: string } | null>(null)
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({})
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})
  const [previewZoom, setPreviewZoom] = useState(1)
  const [submitted, setSubmitted] = useState<SubmittedQuotation[]>([])
  const previousStatuses = useRef<Record<string, string>>({})

  const loadFeed = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/industry-data?collection=requirements&feed=workshop', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new Error(body?.error || 'Unable to load requirement feed.')
      setRequirements(body)
    } catch (err) {
      setRequirements([])
      setError(err instanceof Error ? err.message : 'Unable to load requirement feed.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSubmitted = useCallback(async () => {
    try { const response = await fetch('/api/quotations', { headers: { Authorization: `Bearer ${getToken()}` } }); if (response.ok) setSubmitted(await response.json()) } catch { /* Keep current list on temporary failures. */ }
  }, [])
  useEffect(() => { void loadFeed(); void loadSubmitted(); const timer = window.setInterval(() => { void loadFeed(); void loadSubmitted() }, 30000); return () => window.clearInterval(timer) }, [loadFeed, loadSubmitted])
  useEffect(() => { submitted.forEach(q => { const previous = previousStatuses.current[q.id]; if (previous && previous !== q.status) { const message = `Your quotation for ${q.requirementTitle} was ${q.status.toLowerCase()}.`; showToast(message, q.status === 'Accepted' ? 'success' : 'warning'); triggerNotification({ id: `quote-${q.id}-${q.status}`, title: `Quotation ${q.status}`, message, route: '/workshop/quotations', actionLabel: 'View Quotations →', tag: `quote-${q.id}-${q.status}` }) } previousStatuses.current[q.id] = q.status }) }, [submitted, showToast, triggerNotification])
  useEffect(() => {
    if (!attachmentPreview) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && attachmentPreview.index > 0) setAttachmentPreview(current => current ? { ...current, index: current.index - 1 } : current)
      if (event.key === 'ArrowRight' && attachmentPreview.index < attachmentPreview.files.length - 1) setAttachmentPreview(current => current ? { ...current, index: current.index + 1 } : current)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [attachmentPreview])
  useEffect(() => { setPreviewZoom(1) }, [attachmentPreview?.index])

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Requirement Feed</h1>
          <p className="page-subtitle">Live industry requirements — review and submit quotations directly.</p>
        </div>
        <div className="flex gap-2"><GlowButton variant="outline" size="sm" onClick={() => navigate(-1)}>Back</GlowButton><GlowButton variant="outline" size="sm" icon={<RefreshCw size={15} />} onClick={() => void loadFeed()} loading={loading}>Refresh</GlowButton></div>
      </div>

      {error && <GlassCard className="p-4 text-sm text-red-300 border-red-400/30">{error}</GlassCard>}

      {submitted.length > 0 && <GlassCard className="p-4"><p className="text-xs font-bold text-highlight mb-3">My submitted quotations</p><div className="space-y-2">{submitted.slice(0, 5).map(q => <div key={q.id} className="flex justify-between gap-3 text-xs"><span className="text-glass truncate">{q.requirementTitle}</span><span className={q.status === 'Accepted' ? 'text-emerald-400' : q.status === 'Rejected' ? 'text-red-400' : 'text-amber-400'}>{q.status} · {formatCurrency(q.grandTotal)}</span></div>)}</div></GlassCard>}

      <div className="space-y-4">
        {loading && !requirements.length ? (
          <GlassCard className="p-8 text-center text-glass-dim">Loading industry requirements...</GlassCard>
        ) : requirements.length === 0 ? (
          <GlassCard className="p-8 text-center text-glass-dim">No industry requirements posted yet.</GlassCard>
        ) : requirements.map(item => (
          <GlassCard key={item.id} className="p-5 border-glass-bright">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="glass-badge">{item.status}</span>
                  <span className="text-[10px] uppercase tracking-wide text-glass-dim font-mono">{item.id}</span>
                </div>
                <h2 className="mt-3 text-lg font-bold font-sora text-highlight">{item.jobTitle}</h2>
                <p className="mt-2 text-sm text-glass leading-relaxed">{item.description}</p>
              </div>
              <div className="lg:text-right flex-shrink-0 space-y-2">
                <p className="flex lg:justify-end items-center gap-2 text-sm font-semibold text-highlight">
                  <Building2 size={15} className="text-accent" />{item.companyName || 'Industry Account'}
                </p>
                <p className="text-xs text-glass-dim">Posted {formatDate(item.createdAt)}</p>
                {/* Send Quotation Button */}
                <GlowButton
                  size="sm"
                  icon={<Send size={14} />}
                  onClick={() => setQuoting(item)}
                  className="w-full lg:w-auto"
                >
                  Send Quotation
                </GlowButton>
                <div className="flex gap-2"><button className="text-xs text-accent hover:text-highlight" onClick={() => setDetails(item)}><Info size={13} className="inline mr-1" />More info</button>{item.customerId && <button className="text-xs text-accent hover:text-highlight" onClick={() => navigate(`/workshop/chats?customerId=${encodeURIComponent(item.customerId!)}&customerName=${encodeURIComponent(item.customerName || item.companyName || 'Industry Customer')}`)}><MessageCircle size={13} className="inline mr-1" />Chat</button>}</div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="rounded-lg border border-glass/10 bg-white/5 p-3">
                <p className="flex items-center gap-2 text-[10px] uppercase text-glass-dim"><ClipboardList size={13} />Category</p>
                <p className="mt-1 text-sm text-highlight">{item.category}</p>
              </div>
              <div className="rounded-lg border border-glass/10 bg-white/5 p-3">
                <p className="flex items-center gap-2 text-[10px] uppercase text-glass-dim"><Package size={13} />Quantity</p>
                <p className="mt-1 text-sm text-highlight">{item.quantity} {item.unit}</p>
              </div>
              <div className="rounded-lg border border-glass/10 bg-white/5 p-3">
                <p className="flex items-center gap-2 text-[10px] uppercase text-glass-dim"><CalendarDays size={13} />Delivery</p>
                <p className="mt-1 text-sm text-highlight">{formatDate(item.deliveryDate)}</p>
              </div>
              <div className="rounded-lg border border-glass/10 bg-white/5 p-3">
                <p className="flex items-center gap-2 text-[10px] uppercase text-glass-dim"><IndianRupee size={13} />Budget</p>
                <p className="mt-1 text-sm text-highlight">{formatBudget(item.budget)}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-glass">
              <p><span className="text-glass-dim">Material:</span> {item.materialSpecification}</p>
              <p><span className="text-glass-dim">Process:</span> {item.manufacturingProcess}</p>
              <p><span className="text-glass-dim">Certifications:</span> {item.certifications || 'Not specified'}</p>
              <p className="flex items-center gap-1"><MapPin size={13} className="text-accent" />{item.deliveryLocation}</p>
            </div>

            {referenceImages(item).length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-glass-dim">Reference images</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {referenceImages(item).filter(file => !failedImages[file]).map((file, index, files) => (
                    <button key={file} type="button" onClick={() => setAttachmentPreview({ files, index, label: `${item.jobTitle} — reference image ${index + 1}` })} className="group relative min-h-36 overflow-hidden rounded-xl border border-glass/10 bg-white/5 text-left focus:outline-none focus:ring-2 focus:ring-accent">
                      {!loadedImages[file] && <span className="absolute inset-0 animate-pulse bg-white/10" aria-label="Loading reference image" />}
                      <img src={attachmentSource(file)} alt={`${item.jobTitle} reference image ${index + 1}`} loading="lazy" onLoad={() => setLoadedImages(current => ({ ...current, [file]: true }))} onError={() => setFailedImages(current => ({ ...current, [file]: true }))} className={`h-48 w-full object-contain p-2 transition duration-200 group-hover:scale-[1.02] ${loadedImages[file] ? 'opacity-100' : 'opacity-0'}`} />
                      <span className="absolute bottom-2 right-2 rounded-md bg-[#323232]/85 px-2 py-1 text-[10px] text-[#DDD0C8] opacity-0 transition group-hover:opacity-100">Open preview</span>
                    </button>
                  ))}
                </div>
                {referenceImages(item).every(file => failedImages[file]) && <p className="mt-2 text-xs text-red-300">The reference image could not be loaded. Please refresh or ask the industry to upload it again.</p>}
              </div>
            )}

            {(item.drawingFile || item.technicalFile || item.notes) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {item.drawingFile && !isImageAttachment(item.drawingFile) && <AttachmentAction file={item.drawingFile} label="Open drawing" onPreview={() => undefined} />}
                {item.technicalFile && !isImageAttachment(item.technicalFile) && <AttachmentAction file={item.technicalFile} label="Open attachment" onPreview={() => undefined} />}
                {item.notes && <span className="text-xs text-glass-dim">{item.notes}</span>}
              </div>
            )}
          </GlassCard>
        ))}
      </div>

      {/* Quotation Submit Modal */}
      {quoting && (
        <Modal
          open={!!quoting}
          onClose={() => setQuoting(null)}
          title={`Submit Quotation — ${quoting.jobTitle}`}
        >
          <QuoteModal requirement={quoting} onClose={() => setQuoting(null)} />
        </Modal>
      )}
      {details && <Modal open={!!details} onClose={() => setDetails(null)} title={details.jobTitle} maxWidth="lg"><div className="space-y-4 text-sm text-glass"><p>{details.description}</p><div className="grid grid-cols-2 gap-3 text-xs"><p>Material: {details.materialSpecification}</p><p>Process: {details.manufacturingProcess}</p><p>Delivery: {formatDate(details.deliveryDate)}</p><p>Location: {details.deliveryLocation}</p></div><div className="grid sm:grid-cols-2 gap-3">{[details.drawingFile, details.technicalFile].filter(Boolean).map((file, index) => <div key={index} className="rounded-xl border border-glass/10 p-3">{typeof file === 'string' && isImageAttachment(file) ? <img src={attachmentSource(file)} alt="Requirement attachment" className="w-full max-h-56 object-contain rounded-lg" /> : <button type="button" onClick={() => void downloadAttachment(String(file), `requirement-attachment-${index + 1}`)} className="text-xs text-accent"><Download size={14} className="inline mr-1" />Download attachment</button>}</div>)}</div>{!details.drawingFile && !details.technicalFile && <p className="text-xs text-glass-dim">No drawings or images attached to this requirement.</p>}</div></Modal>}
      {attachmentPreview && <Modal open={!!attachmentPreview} onClose={() => setAttachmentPreview(null)} title={attachmentPreview.label} maxWidth="lg"><div className="space-y-4"><div className="relative flex min-h-[55vh] items-center justify-center overflow-hidden rounded-xl border border-glass/10 bg-[#323232]"><img src={attachmentSource(attachmentPreview.files[attachmentPreview.index])} alt={attachmentPreview.label} onError={() => { showToast('This reference image is no longer available.', 'error'); setAttachmentPreview(null) }} className="max-h-[68vh] max-w-full object-contain transition-transform duration-200" style={{ transform: `scale(${previewZoom})` }} />{attachmentPreview.files.length > 1 && <><button type="button" aria-label="Previous image" disabled={attachmentPreview.index === 0} onClick={() => setAttachmentPreview(current => current ? { ...current, index: current.index - 1 } : current)} className="absolute left-3 rounded-full bg-[#323232]/90 p-2 text-[#DDD0C8] disabled:opacity-35"><ChevronLeft size={20} /></button><button type="button" aria-label="Next image" disabled={attachmentPreview.index === attachmentPreview.files.length - 1} onClick={() => setAttachmentPreview(current => current ? { ...current, index: current.index + 1 } : current)} className="absolute right-3 rounded-full bg-[#323232]/90 p-2 text-[#DDD0C8] disabled:opacity-35"><ChevronRight size={20} /></button></>}</div><div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-glass-dim">{attachmentPreview.index + 1} of {attachmentPreview.files.length} · Use Escape to close</span><div className="flex gap-2"><GlowButton size="sm" variant="outline" icon={<ZoomOut size={14} />} onClick={() => setPreviewZoom(value => Math.max(1, Number((value - 0.25).toFixed(2))))}>Zoom out</GlowButton><GlowButton size="sm" variant="outline" icon={<ZoomIn size={14} />} onClick={() => setPreviewZoom(value => Math.min(3, Number((value + 0.25).toFixed(2))))}>Zoom in</GlowButton><GlowButton size="sm" icon={<Download size={14} />} onClick={() => void downloadAttachment(attachmentPreview.files[attachmentPreview.index], attachmentPreview.label)}>Download</GlowButton></div></div></div></Modal>}
    </div>
  )
}
