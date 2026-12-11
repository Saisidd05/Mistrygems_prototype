import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  IndianRupee,
  CheckCircle2,
  Users,
  Plus,
  ChevronRight,
  BarChart3,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { StatCard } from '../components/ui/StatCard'
import { ChartCard } from '../components/ui/ChartCard'
import { StatusChip } from '../components/ui/StatusChip'
import { Drawer } from '../components/ui/Drawer'
import { EmptyState } from '../components/ui/EmptyState'
import { RevenueChart, StatusPieChart } from '../components/ui/Charts'
import { Modal } from '../components/ui/Modal'
import { JobForm } from '../components/forms/JobForm'
import { useToast } from '../components/ui/Toast'
import { formatCurrency, formatDate, downloadCSV } from '../lib/utils'
import type { Job } from '../lib/data'

export function Dashboard() {
  const { jobs, customers, addJob } = useAppData()
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [openNewJobModal, setOpenNewJobModal] = useState(false)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [period, setPeriod] = useState<string>('30d')

  const activeJobs = jobs.filter(j => j.status !== 'Completed' && j.status !== 'Invoiced')
  const completedJobs = jobs.filter(j => j.status === 'Completed' || j.status === 'Invoiced')
  const totalRevenue = jobs.reduce((acc, j) => acc + (j.revenue || 0), 0)
  const completionPct = jobs.length > 0 ? Math.round((completedJobs.length / jobs.length) * 100) : 0

  const monthlyData = useMemo(() => {
    const grouped = jobs.reduce<{ month: string; revenue: number; jobs: number }[]>((result, job) => {
      const month = new Date(job.createdAt).toLocaleString('en', { month: 'short' })
      const entry = result.find(item => item.month === month)
      if (entry) {
        entry.revenue += job.revenue || 0
        entry.jobs += 1
      } else {
        result.push({ month, revenue: job.revenue || 0, jobs: 1 })
      }
      return result
    }, [])
    if (period === '7d') return grouped.slice(-3)
    if (period === '30d') return grouped.slice(-6)
    return grouped
  }, [jobs, period])

  const statusColors: Record<string, string> = {
    New: '#3B82F6',
    Quoted: '#22C3E6',
    Approved: '#0B1F4D',
    Procuring: '#F59E0B',
    'In Progress': '#6366F1',
    'Quality Check': '#8B5CF6',
    Completed: '#10B981',
    Invoiced: '#14B8A6',
  }

  const statusData = Object.entries(
    jobs.reduce<Record<string, number>>((counts, job) => ({ ...counts, [job.status]: (counts[job.status] || 0) + 1 }), {})
  ).map(([name, value]) => ({ name, value, color: statusColors[name] || '#8A8A85' }))

  const customerNames = customers.map(c => c.name)

  const handleCreateJob = (data: Omit<Job, 'id' | 'createdAt'>) => {
    addJob(data)
    setOpenNewJobModal(false)
    showToast('New manufacturing job created successfully!', 'success')
  }

  const handleExportRevenue = () => {
    downloadCSV(monthlyData as unknown as Record<string, unknown>[], `mistry_gems_revenue_${period}`)
    showToast('Revenue summary exported to CSV', 'info')
  }

  return (
    <div className="space-y-6">
      {/* Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F4D] dark:text-[#22C3E6]">
            Workshop Workspace
          </p>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--mg-text)]">
            Welcome back, {user?.name || 'Owner'}
          </h2>
          <p className="mt-1 text-sm text-[var(--mg-muted)]">
            Here is your live production pipeline, revenue trend, and order status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/workshop/reports')}
            className="mg-btn-secondary"
          >
            <BarChart3 size={15} strokeWidth={1.75} />
            View Reports
          </button>
          <button
            type="button"
            onClick={() => setOpenNewJobModal(true)}
            className="mg-btn-primary"
          >
            <Plus size={16} strokeWidth={2} />
            New Job
          </button>
        </div>
      </div>

      {/* 4 Stat Cards (Count-up + Trend Chips + Progress Ring on Completed) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Jobs"
          value={activeJobs.length}
          subtitle={`${jobs.length} total orders recorded`}
          trend={activeJobs.length > 0 ? 'Active' : 'Idle'}
          trendTone="info"
          icon={<Briefcase size={20} strokeWidth={1.75} />}
          delay={0}
          onClick={() => navigate('/workshop/jobs')}
        />
        <StatCard
          title="Total Revenue"
          value={totalRevenue}
          prefix="₹"
          subtitle="Across all workshop orders"
          trend="+12%"
          trendTone="success"
          icon={<IndianRupee size={20} strokeWidth={1.75} />}
          delay={0.06}
          onClick={() => navigate('/workshop/invoices')}
        />
        <StatCard
          title="Completed Orders"
          value={completedJobs.length}
          subtitle="On-time delivery progress"
          progressPercent={completionPct}
          icon={<CheckCircle2 size={20} strokeWidth={1.75} />}
          delay={0.12}
          onClick={() => navigate('/workshop/jobs')}
        />
        <StatCard
          title="Customers"
          value={customers.length}
          subtitle="Active industrial accounts"
          trend="Verified"
          trendTone="cyan"
          icon={<Users size={20} strokeWidth={1.75} />}
          delay={0.18}
          onClick={() => navigate('/workshop/customers')}
        />
      </div>

      {/* Charts Row: Revenue Chart + Job Status Donut */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Revenue & Performance"
          subtitle="Monthly revenue velocity across completed and active jobs"
          tabs={['7d', '30d', '12m']}
          activeTab={period}
          onTabChange={setPeriod}
          onExportCsv={handleExportRevenue}
          className="lg:col-span-8"
          delay={0.14}
        >
          {monthlyData.length > 0 ? (
            <RevenueChart data={monthlyData} />
          ) : (
            <EmptyState
              title="No revenue data yet"
              description="Create your first manufacturing job to populate revenue and performance analytics."
              action={
                <button type="button" onClick={() => setOpenNewJobModal(true)} className="mg-btn-primary">
                  <Plus size={15} /> Create First Job
                </button>
              }
            />
          )}
        </ChartCard>

        <ChartCard
          title="Job Status Distribution"
          subtitle="Live breakdown by workflow stage"
          className="lg:col-span-4"
          delay={0.2}
        >
          {statusData.length > 0 ? (
            <div className="space-y-4">
              <StatusPieChart data={statusData} />
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--mg-border)]">
                {statusData.map(item => (
                  <div key={item.name} className="flex items-center justify-between text-xs px-2 py-1 rounded-xl bg-[var(--mg-surface)]">
                    <span className="flex items-center gap-1.5 truncate text-[var(--mg-text-secondary)]">
                      <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-bold text-[var(--mg-text)]">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No orders in pipeline"
              description="Your active and completed jobs will be visualized here."
            />
          )}
        </ChartCard>
      </div>

      {/* Recent Jobs List */}
      <ChartCard
        title="Recent Jobs"
        subtitle="Click any job row to inspect full specifications"
        headerRight={
          <Link
            to="/workshop/jobs"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F4D] dark:text-[#22C3E6] hover:underline"
          >
            View All <ChevronRight size={14} />
          </Link>
        }
        delay={0.24}
      >
        {jobs.length === 0 ? (
          <EmptyState
            title="No jobs recorded yet"
            description="Start by creating a manufacturing job or quoting a requirement from the Industry Feed."
            action={
              <button type="button" onClick={() => setOpenNewJobModal(true)} className="mg-btn-primary">
                <Plus size={15} /> Create New Job
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Job ID</th>
                  <th>Customer</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Deadline</th>
                  <th className="text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 6).map(job => (
                  <tr
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className="cursor-pointer"
                  >
                    <td className="font-mono text-xs font-bold text-[#0B1F4D] dark:text-[#22C3E6]">{job.id}</td>
                    <td className="font-semibold text-[var(--mg-text)]">{job.customer}</td>
                    <td className="max-w-xs truncate text-xs text-[var(--mg-muted)]">{job.description}</td>
                    <td><StatusChip label={job.status} /></td>
                    <td><StatusChip label={job.priority} dot={false} /></td>
                    <td className="text-xs text-[var(--mg-muted)]">{formatDate(job.deadline)}</td>
                    <td className="text-right font-heading font-bold">{formatCurrency(job.revenue || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      {/* New Job Modal */}
      <Modal
        open={openNewJobModal}
        onClose={() => setOpenNewJobModal(false)}
        title="Create New Manufacturing Job"
      >
        <JobForm
          customers={customerNames}
          onSubmit={handleCreateJob}
          onCancel={() => setOpenNewJobModal(false)}
        />
      </Modal>

      {/* Job Detail Side Drawer */}
      <Drawer
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Job ${selectedJob.id}` : 'Job Details'}
        subtitle={selectedJob?.customer}
      >
        {selectedJob && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusChip label={selectedJob.status} />
              <StatusChip label={`${selectedJob.priority} Priority`} dot={false} />
            </div>

            <div className="rounded-2xl bg-[var(--mg-surface)] p-4 border border-[var(--mg-border)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mg-muted)]">Description</p>
              <p className="mt-1 text-sm text-[var(--mg-text)] leading-relaxed">{selectedJob.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[var(--mg-surface)] p-3.5 border border-[var(--mg-border)]">
                <p className="text-[11px] text-[var(--mg-muted)]">Deadline</p>
                <p className="mt-1 font-heading text-sm font-bold">{formatDate(selectedJob.deadline)}</p>
              </div>
              <div className="rounded-2xl bg-[var(--mg-surface)] p-3.5 border border-[var(--mg-border)]">
                <p className="text-[11px] text-[var(--mg-muted)]">Revenue</p>
                <p className="mt-1 font-heading text-sm font-bold">{formatCurrency(selectedJob.revenue || 0)}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--mg-border)] flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedJob(null)} className="mg-btn-secondary">
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedJob(null)
                  navigate('/workshop/jobs')
                }}
                className="mg-btn-primary"
              >
                Manage in Jobs
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
