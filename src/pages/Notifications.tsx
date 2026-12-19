import React from 'react'
import { CalendarClock, CheckCheck, Trash2, ShieldAlert, Info, CheckCircle2, AlertTriangle, Wrench } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { GlassCard } from '../components/ui/GlassCard'
import { GlowButton } from '../components/ui/GlowButton'
import { useToast } from '../components/ui/Toast'
import { inferNotificationPurpose } from '../context/ChatNotificationContext'

export function Notifications() {
  const { notifications, markNotificationRead, markAllRead, deleteNotification } = useAppData()
  const { showToast } = useToast()
  const unreadNotifications = notifications.filter(n => !n.read)

  const handleMarkAll = () => {
    markAllRead()
    showToast('All notifications marked as read.', 'success')
  }

  const handleDelete = (id: string) => {
    deleteNotification(id)
    showToast('Notification cleared.', 'info')
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications Feed</h1>
          <p className="page-subtitle">Branded Mistry Gems alerts for job processes, delivery schedules, quotations, billing, and chats.</p>
        </div>
        <GlowButton variant="outline" size="sm" icon={<CheckCheck size={16} />} onClick={handleMarkAll}>
          Mark All Read
        </GlowButton>
      </div>

      <div className="space-y-3">
        {unreadNotifications.length === 0 ? (
          <GlassCard className="p-8 text-center text-glass-dim">
            No unread notifications.
          </GlassCard>
        ) : (
          unreadNotifications.map(n => {
            const purpose = n.purpose || inferNotificationPurpose(n.title, n.message)
            return (
              <GlassCard key={n.id} className="p-4 flex items-start gap-4 border-accent/40 bg-white/5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 shadow-sm">
                  <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold text-highlight">Mistry Gems</span>
                      <span className="rounded-full bg-sky-500/20 border border-sky-400/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        {purpose}
                      </span>
                      {n.type === 'success' && <CheckCircle2 size={14} className="text-emerald-400" />}
                      {n.type === 'warning' && <AlertTriangle size={14} className="text-amber-400" />}
                      {n.type === 'error' && <ShieldAlert size={14} className="text-red-400" />}
                      {n.type === 'info' && <Info size={14} className="text-sky-400" />}
                    </div>
                    <span className="text-[10px] text-glass-dim">{n.time}</span>
                  </div>

                  <h4 className="mt-1.5 text-xs font-bold text-highlight">{n.title}</h4>
                  <p className="text-xs text-glass mt-1">{n.message}</p>

                  {(n.processStage || n.deliveryDate) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {n.processStage && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-highlight">
                          <Wrench size={11} />
                          <span>Process: {n.processStage}</span>
                        </span>
                      )}
                      {n.deliveryDate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CalendarClock size={11} />
                          <span>Delivery: {n.deliveryDate}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button onClick={() => markNotificationRead(n.id)} className="p-1.5 hover:bg-white/10 rounded text-glass-dim hover:text-accent" title="Mark as read">
                    <CheckCheck size={15} />
                  </button>
                  <button onClick={() => handleDelete(n.id)} className="p-1.5 hover:bg-white/10 rounded text-glass-dim hover:text-red-400" title="Delete">
                    <Trash2 size={15} />
                  </button>
                </div>
              </GlassCard>
            )
          })
        )}
      </div>
    </div>
  )
}
