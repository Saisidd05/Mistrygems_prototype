import React, { useState } from 'react'
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Kanban,
  Table as TableIcon,
  LayoutGrid,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useAppData } from '../context/AppDataContext'
import { StatusChip } from '../components/ui/StatusChip'
import { DataTable, Column } from '../components/ui/DataTable'
import { Drawer } from '../components/ui/Drawer'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { JobForm } from '../components/forms/JobForm'
import { useToast } from '../components/ui/Toast'
import { formatCurrency, formatDate, downloadCSV } from '../lib/utils'
import type { Job, JobStatus } from '../lib/data'

const statuses: JobStatus[] = ['New', 'Quoted', 'Approved', 'Procuring', 'In Progress', 'Quality Check', 'Completed', 'Invoiced']

export function Jobs() {
  const { jobs, customers, addJob, updateJob, deleteJob } = useAppData()
  const { showToast } = useToast()

  const [viewMode, setViewMode] = useState<'table' | 'grid' | 'kanban'>('table')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [priorityFilter, setPriorityFilter] = useState<string>('All')

  const [openModal, setOpenModal] = useState(false)
  const [editingJob, setEditingJob] = useState<Job | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [viewingJob, setViewingJob] = useState<Job | null>(null)

  const customerNames = customers.map(c => c.name)

  const filteredJobs = jobs.filter(j => {
    const q = search.toLowerCase()
    const matchSearch =
      j.id.toLowerCase().includes(q) ||
      j.customer.toLowerCase().includes(q) ||
      j.description.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'All' || j.status === statusFilter
    const matchPriority = priorityFilter === 'All' || j.priority === priorityFilter
    return matchSearch && matchStatus && matchPriority
  })

  const handleFormSubmit = (data: Omit<Job, 'id' | 'createdAt'>) => {
    if (editingJob) {
      updateJob(editingJob.id, data)
      showToast(`Job ${editingJob.id} updated successfully!`, 'success')
    } else {
      addJob(data)
      showToast('New job created successfully!', 'success')
    }
    setOpenModal(false)
    setEditingJob(null)
  }

  const handleDelete = () => {
    if (deletingId) {
      deleteJob(deletingId)
      showToast(`Job ${deletingId} deleted.`, 'warning')
      setDeletingId(null)
      if (viewingJob?.id === deletingId) setViewingJob(null)
    }
  }

  const handleExport = () => {
    downloadCSV(filteredJobs as unknown as Record<string, unknown>[], 'mistry_gems_jobs')
    showToast('Exported jobs to CSV!', 'info')
  }

  const columns: Column<Job>[] = [
    {
      key: 'id',
      header: 'Job ID',
      render: job => <span className="font-mono text-xs font-bold text-[#0B1F4D] dark:text-[#22C3E6]">{job.id}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: job => <span className="font-semibold text-[var(--mg-text)]">{job.customer}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: job => <span className="block max-w-xs truncate text-xs text-[var(--mg-muted)]">{job.description}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: job => <StatusChip label={job.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: job => <StatusChip label={job.priority} dot={false} />,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: job => <span className="text-xs text-[var(--mg-muted)]">{formatDate(job.deadline)}</span>,
    },
    {
      key: 'revenue',
      header: 'Revenue',
      render: job => <span className="font-heading font-bold">{formatCurrency(job.revenue || 0)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: job => (
        <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
          <button
            type="button"
            aria-label={`Edit ${job.id}`}
            onClick={() => {
              setEditingJob(job)
              setOpenModal(true)
            }}
            className="rounded-full p-2 text-[var(--mg-muted)] hover:bg-[var(--mg-surface-secondary)] hover:text-[var(--mg-text)]"
          >
            <Edit2 size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label={`Delete ${job.id}`}
            onClick={() => setDeletingId(job.id)}
            className="rounded-full p-2 text-[#EF4444]/80 hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
          >
            <Trash2 size={14} strokeWidth={1.75} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Manufacturing Jobs</h2>
          <p className="page-subtitle">Track, manage, and advance production orders across your workshop.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExport} className="mg-btn-secondary">
            <Download size={14} strokeWidth={1.75} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingJob(null)
              setOpenModal(true)
            }}
            className="mg-btn-primary"
          >
            <Plus size={16} strokeWidth={2} />
            New Job
          </button>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="mg-card p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mg-muted)]" />
          <input
            className="mg-input !rounded-full pl-10"
            placeholder="Search job ID, customer, description…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by status"
            className="mg-select !w-auto !rounded-full !py-2 text-xs font-medium"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {statuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            className="mg-select !w-auto !rounded-full !py-2 text-xs font-medium"
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <div className="inline-flex rounded-full bg-[var(--mg-surface-secondary)] p-1 border border-[var(--mg-border)]">
            {[
              { id: 'table' as const, icon: TableIcon, label: 'Table view' },
              { id: 'grid' as const, icon: LayoutGrid, label: 'Grid view' },
              { id: 'kanban' as const, icon: Kanban, label: 'Kanban view' },
            ].map(v => {
              const Icon = v.icon
              const active = viewMode === v.id
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-label={v.label}
                  onClick={() => setViewMode(v.id)}
                  className={`rounded-full p-2 transition-all ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#22C3E6] dark:text-[#0A1128]'
                      : 'text-[var(--mg-muted)] hover:text-[var(--mg-text)]'
                  }`}
                >
                  <Icon size={15} strokeWidth={1.75} />
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Table / Grid / Kanban */}
      {viewMode === 'table' && (
        <DataTable
          columns={columns}
          data={filteredJobs}
          keyExtractor={j => j.id}
          onRowClick={job => setViewingJob(job)}
          emptyTitle="No matching jobs"
          emptyDescription="Adjust your filters or create a new manufacturing job."
          emptyAction={
            <button type="button" onClick={() => setOpenModal(true)} className="mg-btn-primary">
              <Plus size={15} /> Create Job
            </button>
          }
        />
      )}

      {viewMode === 'grid' && (
        filteredJobs.length === 0 ? (
          <EmptyState title="No matching jobs" description="Adjust your filters or create a new manufacturing job." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredJobs.map((job, idx) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.3) }}
                whileHover={{ y: -4 }}
                onClick={() => setViewingJob(job)}
                className="mg-card mg-card-interactive p-5 cursor-pointer flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0B1F4D] dark:text-[#22C3E6]">{job.id}</span>
                    <StatusChip label={job.status} />
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-[var(--mg-text)]">{job.customer}</h3>
                  <p className="mt-1 text-xs text-[var(--mg-muted)] line-clamp-2">{job.description}</p>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--mg-border)] pt-3 text-xs">
                  <StatusChip label={job.priority} dot={false} />
                  <span className="font-heading font-extrabold">{formatCurrency(job.revenue || 0)}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )
      )}

      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {['New', 'Quoted', 'Approved', 'In Progress', 'Quality Check', 'Completed'].map(colStatus => {
            const colJobs = filteredJobs.filter(j => j.status === colStatus)
            return (
              <div
                key={colStatus}
                className="w-72 flex-shrink-0 rounded-[22px] border border-[var(--mg-border)] bg-[var(--mg-surface)] p-3.5"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[var(--mg-text)]">
                    {colStatus}
                  </span>
                  <span className="rounded-full bg-[var(--mg-card)] px-2 py-0.5 text-[11px] font-bold text-[var(--mg-muted)] border border-[var(--mg-border)]">
                    {colJobs.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colJobs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--mg-border)] py-6 text-center text-[11px] text-[var(--mg-muted)]">
                      No jobs
                    </div>
                  ) : (
                    colJobs.map(job => (
                      <div
                        key={job.id}
                        onClick={() => setViewingJob(job)}
                        className="mg-card p-3.5 cursor-pointer hover:-translate-y-0.5 transition-transform space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#0B1F4D] dark:text-[#22C3E6]">{job.id}</span>
                          <StatusChip label={job.priority} dot={false} />
                        </div>
                        <p className="text-xs font-bold text-[var(--mg-text)]">{job.customer}</p>
                        <p className="text-[11px] text-[var(--mg-muted)] line-clamp-2">{job.description}</p>
                        <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--mg-muted)]">
                          <span>{formatDate(job.deadline)}</span>
                          <span className="font-bold text-[var(--mg-text)]">{formatCurrency(job.revenue || 0)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail Side Drawer */}
      <Drawer
        open={!!viewingJob}
        onClose={() => setViewingJob(null)}
        title={viewingJob ? `Job ${viewingJob.id}` : 'Job Details'}
        subtitle={viewingJob?.customer}
      >
        {viewingJob && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusChip label={viewingJob.status} />
              <StatusChip label={`${viewingJob.priority} Priority`} dot={false} />
            </div>

            <div className="rounded-2xl bg-[var(--mg-surface)] p-4 border border-[var(--mg-border)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mg-muted)]">Description</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--mg-text)]">{viewingJob.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[var(--mg-surface)] p-3.5 border border-[var(--mg-border)]">
                <p className="text-[11px] text-[var(--mg-muted)]">Deadline</p>
                <p className="mt-1 font-heading text-sm font-bold">{formatDate(viewingJob.deadline)}</p>
              </div>
              <div className="rounded-2xl bg-[var(--mg-surface)] p-3.5 border border-[var(--mg-border)]">
                <p className="text-[11px] text-[var(--mg-muted)]">Revenue</p>
                <p className="mt-1 font-heading text-sm font-bold">{formatCurrency(viewingJob.revenue || 0)}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--mg-muted)] mb-1.5">Quick Status Update</label>
              <select
                value={viewingJob.status}
                onChange={e => {
                  const next = e.target.value as JobStatus
                  updateJob(viewingJob.id, { status: next })
                  setViewingJob({ ...viewingJob, status: next })
                  showToast(`Status updated to ${next}`, 'success')
                }}
                className="mg-select"
              >
                {statuses.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[var(--mg-border)]">
              <button
                type="button"
                onClick={() => setDeletingId(viewingJob.id)}
                className="rounded-full px-4 py-2 text-xs font-semibold text-[#EF4444] hover:bg-[#EF4444]/10"
              >
                Delete Job
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingJob(viewingJob)
                  setViewingJob(null)
                  setOpenModal(true)
                }}
                className="mg-btn-primary"
              >
                <Edit2 size={14} /> Edit Job
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create / Edit Modal */}
      <Modal
        open={openModal}
        onClose={() => {
          setOpenModal(false)
          setEditingJob(null)
        }}
        title={editingJob ? `Edit Job ${editingJob.id}` : 'Create New Job'}
      >
        <JobForm
          initial={editingJob || undefined}
          customers={customerNames}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setOpenModal(false)
            setEditingJob(null)
          }}
        />
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Manufacturing Job"
        message={`Are you sure you want to delete job ${deletingId}? This action cannot be undone.`}
      />
    </div>
  )
}
