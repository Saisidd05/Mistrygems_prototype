import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Receipt, Truck, CheckCircle2, Clock, IndianRupee,
  Search, Eye, Calendar, CreditCard, FileText, MapPin,
  Building2, ArrowUpDown, RefreshCw, Phone, Mail, RotateCcw
} from 'lucide-react'
import { GlassCard, StatCard } from '../../components/ui/GlassCard'
import { GlowButton } from '../../components/ui/GlowButton'
import { Modal } from '../../components/ui/Modal'
import { formatCurrency, formatDate, cn } from '../../lib/utils'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface PurchaseOrderItem {
  name: string
  description?: string
  quantity: number
  unitPrice: number
  total: number
}

interface PaymentTransaction {
  id: string
  date: string
  amount: number
  method?: string
  reference?: string
  type?: 'payment' | 'refund'
}

interface PurchaseOrder {
  id: string
  workshopId?: string
  workshopName: string
  workshopEmail?: string
  workshopPhone?: string
  workshopAddress?: string
  workshopGstin?: string
  orderDate: string
  createdAt: string
  items: PurchaseOrderItem[]
  subtotal: number
  tax: number
  gstRate?: number
  totalAmount: number
  paidAmount: number
  balance: number
  paymentStatus: 'Paid' | 'Partial' | 'Pending' | 'Refunded'
  orderStatus: 'Processing' | 'Completed' | 'Delivered' | 'Cancelled'
  payments: PaymentTransaction[]
  deliveryAddress?: string
  deliveryDate?: string
  deliveryStatus?: string
  trackingNumber?: string
  completionDate?: string
  invoiceNumber?: string
  invoiceUrl?: string
  notes?: string
  requirementId?: string
  quotationId?: string
  companyName?: string
}

type OrderStatusFilter = '' | 'CompletedAndDelivered' | 'Processing' | 'Completed' | 'Delivered' | 'Cancelled'
type PaymentStatusFilter = '' | 'Paid' | 'Partial' | 'Pending' | 'Refunded'
type SortOrder = 'newest' | 'oldest'

/* ------------------------------------------------------------------ */
/*  API helper                                                         */
/* ------------------------------------------------------------------ */

const getToken = (): string => {
  const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
  if (!saved) return ''
  try {
    return JSON.parse(saved)?.token || ''
  } catch {
    return ''
  }
}

const fetchPurchaseHistory = async (): Promise<PurchaseOrder[]> => {
  const token = getToken()
  const response = await fetch('/api/purchase-history', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Failed to load purchase history.')
  }
  const records: PurchaseOrder[] = await response.json()
  return Array.isArray(records) ? records : []
}

/* ------------------------------------------------------------------ */
/*  Badge helpers                                                      */
/* ------------------------------------------------------------------ */

const orderStatusColor: Record<string, string> = {
  Processing: 'bg-amber-700/12 text-amber-900 border-amber-700/30',
  Completed: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/30',
  Delivered: 'bg-[#323232] text-[#DDD0C8] border-[#323232]',
  Cancelled: 'bg-red-700/12 text-red-800 border-red-700/30',
}

const paymentStatusColor: Record<string, string> = {
  Paid: 'bg-emerald-700/12 text-emerald-800 border-emerald-700/30',
  Partial: 'bg-amber-700/12 text-amber-900 border-amber-700/30',
  Pending: 'bg-red-700/12 text-red-800 border-red-700/30',
  Refunded: 'bg-stone-600/15 text-stone-800 border-stone-600/30',
}

function StatusPill({ label, colorMap }: { label: string; colorMap: Record<string, string> }) {
  const classes = colorMap[label] || 'bg-[#323232]/10 text-[#323232] border-[#323232]/20'
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap', classes)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export function PurchaseHistory() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filters & Search
  const [orderIdQuery, setOrderIdQuery] = useState('')
  const [workshopQuery, setWorkshopQuery] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatusFilter>('')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatusFilter>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')

  // Detail modal
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null)

  /* ---- Fetch orders ---- */
  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchPurchaseHistory()
      setOrders(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchase history.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadOrders()
    const timer = window.setInterval(() => void loadOrders(), 30000)
    return () => window.clearInterval(timer)
  }, [loadOrders])

  /* ---- Filtering & sorting ---- */
  const filteredOrders = useMemo(() => {
    let result = [...orders]

    if (orderIdQuery.trim()) {
      const q = orderIdQuery.trim().toLowerCase()
      result = result.filter(o => o.id.toLowerCase().includes(q))
    }

    if (workshopQuery.trim()) {
      const q = workshopQuery.trim().toLowerCase()
      result = result.filter(o => (o.workshopName || '').toLowerCase().includes(q))
    }

    if (orderStatusFilter === 'CompletedAndDelivered') {
      result = result.filter(o => o.orderStatus === 'Completed' || o.orderStatus === 'Delivered')
    } else if (orderStatusFilter) {
      result = result.filter(o => o.orderStatus === orderStatusFilter)
    }

    if (paymentStatusFilter) {
      result = result.filter(o => o.paymentStatus === paymentStatusFilter)
    }

    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00`)
      result = result.filter(o => new Date(o.orderDate || o.createdAt) >= from)
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59.999`)
      result = result.filter(o => new Date(o.orderDate || o.createdAt) <= to)
    }

    result.sort((a, b) => {
      const da = new Date(a.orderDate || a.createdAt).getTime()
      const db = new Date(b.orderDate || b.createdAt).getTime()
      return sortOrder === 'newest' ? db - da : da - db
    })

    return result
  }, [orders, orderIdQuery, workshopQuery, orderStatusFilter, paymentStatusFilter, dateFrom, dateTo, sortOrder])

  /* ---- Summary stats calculated from actual DB records ---- */
  const stats = useMemo(() => {
    const total = orders.length
    const completed = orders.filter(o => o.orderStatus === 'Completed').length
    const delivered = orders.filter(o => o.orderStatus === 'Delivered').length
    const fullyPaid = orders.filter(o => o.paymentStatus === 'Paid').length
    const pendingPayments = orders.filter(o => o.paymentStatus === 'Pending' || o.paymentStatus === 'Partial').length
    const totalPurchaseAmount = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    return { total, completed, delivered, fullyPaid, pendingPayments, totalPurchaseAmount }
  }, [orders])

  const clearFilters = () => {
    setOrderIdQuery('')
    setWorkshopQuery('')
    setOrderStatusFilter('')
    setPaymentStatusFilter('')
    setDateFrom('')
    setDateTo('')
    setSortOrder('newest')
  }

  const hasActiveFilters = Boolean(
    orderIdQuery || workshopQuery || orderStatusFilter || paymentStatusFilter || dateFrom || dateTo || sortOrder !== 'newest'
  )

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Purchase History</h1>
          <p className="page-subtitle">
            View all previously placed orders, completed jobs, deliveries, payment transactions and outstanding balances.
          </p>
        </div>
        <GlowButton
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={() => void loadOrders()}
          loading={loading}
        >
          Refresh
        </GlowButton>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Orders"
          value={stats.total}
          icon={<Receipt size={20} className="text-[#323232]" />}
          sub="All historical orders"
          color="blue"
        />
        <StatCard
          label="Completed Orders"
          value={stats.completed}
          icon={<CheckCircle2 size={20} className="text-emerald-700" />}
          sub="Finished production"
          color="green"
        />
        <StatCard
          label="Delivered Orders"
          value={stats.delivered}
          icon={<Truck size={20} className="text-[#323232]" />}
          sub="Received by company"
          color="cyan"
        />
        <StatCard
          label="Fully Paid Orders"
          value={stats.fullyPaid}
          icon={<IndianRupee size={20} className="text-emerald-700" />}
          sub="Verified payments complete"
          color="green"
        />
        <StatCard
          label="Pending Payments"
          value={stats.pendingPayments}
          icon={<Clock size={20} className="text-amber-700" />}
          sub="Pending or partial balance"
          color="amber"
        />
        <StatCard
          label="Total Purchase Amount"
          value={formatCurrency(stats.totalPurchaseAmount)}
          icon={<IndianRupee size={20} className="text-[#323232]" />}
          sub="All-time purchase value"
          color="blue"
        />
      </div>

      {/* Search & Filters */}
      <GlassCard className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search by Order ID */}
          <label className="text-xs text-glass-dim">
            Order ID
            <div className="relative mt-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-glass-dim" />
              <input
                type="text"
                placeholder="Search Order ID..."
                className="glass-input pl-8 w-full text-xs"
                value={orderIdQuery}
                onChange={e => setOrderIdQuery(e.target.value)}
              />
            </div>
          </label>

          {/* Search by Workshop Name */}
          <label className="text-xs text-glass-dim">
            Workshop Name
            <div className="relative mt-1">
              <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-glass-dim" />
              <input
                type="text"
                placeholder="Search Workshop..."
                className="glass-input pl-8 w-full text-xs"
                value={workshopQuery}
                onChange={e => setWorkshopQuery(e.target.value)}
              />
            </div>
          </label>

          {/* Order Status filter */}
          <label className="text-xs text-glass-dim">
            Order Status
            <select
              className="glass-input mt-1 w-full text-xs"
              value={orderStatusFilter}
              onChange={e => setOrderStatusFilter(e.target.value as OrderStatusFilter)}
            >
              <option value="">All Order Statuses</option>
              <option value="CompletedAndDelivered">Completed & Delivered</option>
              <option value="Processing">Processing</option>
              <option value="Completed">Completed</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </label>

          {/* Payment Status filter */}
          <label className="text-xs text-glass-dim">
            Payment Status
            <select
              className="glass-input mt-1 w-full text-xs"
              value={paymentStatusFilter}
              onChange={e => setPaymentStatusFilter(e.target.value as PaymentStatusFilter)}
            >
              <option value="">All Payment Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Pending">Pending</option>
              <option value="Refunded">Refunded</option>
            </select>
          </label>

          {/* From Date */}
          <label className="text-xs text-glass-dim">
            From Date
            <input
              type="date"
              className="glass-input mt-1 w-full text-xs"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
            />
          </label>

          {/* To Date */}
          <label className="text-xs text-glass-dim">
            To Date
            <input
              type="date"
              className="glass-input mt-1 w-full text-xs"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#323232]/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setOrderStatusFilter(prev =>
                  prev === 'CompletedAndDelivered' ? '' : 'CompletedAndDelivered'
                )
              }
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                orderStatusFilter === 'CompletedAndDelivered'
                  ? 'bg-[#323232] text-[#DDD0C8] border-[#323232]'
                  : 'border-[#323232]/20 text-[#323232] hover:bg-[#323232]/10'
              )}
            >
              Completed & Delivered Only
            </button>

            <button
              type="button"
              onClick={() => setSortOrder(prev => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#323232]/20 text-[#323232] hover:bg-[#323232]/10 transition-all"
            >
              <ArrowUpDown size={13} />
              Sort: {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#323232] hover:underline"
            >
              <RotateCcw size={12} /> Clear Filters
            </button>
          )}
        </div>
      </GlassCard>

      {/* Error state */}
      {error && (
        <div className="rounded-xl bg-red-700/10 border border-red-700/25 px-4 py-3 text-sm text-red-800 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => void loadOrders()} className="underline font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* Desktop / Tablet Table */}
      <GlassCard className="p-4 hidden md:block overflow-x-auto">
        <table className="glass-table min-w-[1020px]">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Workshop Name</th>
              <th>Order Date</th>
              <th>Items</th>
              <th>Total Amount</th>
              <th>Paid Amount</th>
              <th>Balance</th>
              <th>Payment Status</th>
              <th>Order Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && orders.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-16 text-center text-sm text-glass-dim">
                  Loading purchase history...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-16 text-center text-sm text-glass-dim">
                  {orders.length === 0 ? 'No purchase history records found.' : 'No orders match your filters.'}
                </td>
              </tr>
            ) : (
              filteredOrders.map(order => (
                <tr key={order.id}>
                  <td className="font-mono text-xs font-semibold text-[#323232]">{order.id}</td>
                  <td className="text-sm font-medium text-[#323232]">{order.workshopName || '—'}</td>
                  <td className="text-xs text-glass-dim whitespace-nowrap">
                    {formatDate(order.orderDate || order.createdAt)}
                  </td>
                  <td className="text-xs text-[#323232] max-w-[220px] truncate">
                    {order.items.length > 0
                      ? order.items.length === 1
                        ? `${order.items[0].name} (${order.items[0].quantity})`
                        : `${order.items[0].name} +${order.items.length - 1} more`
                      : '—'}
                  </td>
                  <td className="font-semibold text-sm text-[#323232] whitespace-nowrap">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="text-sm text-emerald-800 whitespace-nowrap">
                    {formatCurrency(order.paidAmount)}
                  </td>
                  <td className={cn('text-sm font-medium whitespace-nowrap', order.balance > 0 ? 'text-red-800' : 'text-emerald-800')}>
                    {formatCurrency(order.balance)}
                  </td>
                  <td>
                    <StatusPill label={order.paymentStatus} colorMap={paymentStatusColor} />
                  </td>
                  <td>
                    <StatusPill label={order.orderStatus} colorMap={orderStatusColor} />
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#323232] text-[#DDD0C8] hover:bg-[#1F1F1F] transition-all whitespace-nowrap"
                    >
                      <Eye size={13} /> View Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {!loading && filteredOrders.length > 0 && (
          <p className="mt-3 text-xs text-glass-dim text-right">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>
        )}
      </GlassCard>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {loading && orders.length === 0 ? (
          <GlassCard className="p-8 text-center text-sm text-glass-dim">Loading purchase history...</GlassCard>
        ) : filteredOrders.length === 0 ? (
          <GlassCard className="p-8 text-center text-sm text-glass-dim">
            {orders.length === 0 ? 'No purchase history records found.' : 'No orders match your filters.'}
          </GlassCard>
        ) : (
          filteredOrders.map(order => (
            <GlassCard key={order.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[#323232]">{order.id}</p>
                  <p className="text-sm font-semibold text-[#323232] mt-0.5">{order.workshopName || '—'}</p>
                  <p className="text-xs text-glass-dim">{formatDate(order.orderDate || order.createdAt)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill label={order.orderStatus} colorMap={orderStatusColor} />
                  <StatusPill label={order.paymentStatus} colorMap={paymentStatusColor} />
                </div>
              </div>
              <div className="text-xs text-glass-dim">
                Items:{' '}
                <span className="text-[#323232] font-medium">
                  {order.items.length > 0
                    ? order.items.length === 1
                      ? order.items[0].name
                      : `${order.items[0].name} +${order.items.length - 1} more`
                    : '—'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#323232]/10 text-xs">
                <div>
                  <p className="text-glass-dim">Total</p>
                  <p className="font-semibold text-[#323232]">{formatCurrency(order.totalAmount)}</p>
                </div>
                <div>
                  <p className="text-glass-dim">Paid</p>
                  <p className="font-semibold text-emerald-800">{formatCurrency(order.paidAmount)}</p>
                </div>
                <div>
                  <p className="text-glass-dim">Balance</p>
                  <p className={cn('font-semibold', order.balance > 0 ? 'text-red-800' : 'text-emerald-800')}>
                    {formatCurrency(order.balance)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(order)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#323232] text-[#DDD0C8]"
              >
                <Eye size={13} /> View Details
              </button>
            </GlassCard>
          ))
        )}
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title={`Purchase Details — ${selectedOrder?.id || ''}`}
        maxWidth="lg"
      >
        {selectedOrder && <OrderDetail order={selectedOrder} />}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Order Detail Component                                             */
/* ------------------------------------------------------------------ */

function OrderDetail({ order }: { order: PurchaseOrder }) {
  return (
    <div className="space-y-5 max-h-[72vh] overflow-y-auto pr-1">
      {/* Status badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <StatusPill label={`Order: ${order.orderStatus}`} colorMap={{ [`Order: ${order.orderStatus}`]: orderStatusColor[order.orderStatus] }} />
          <StatusPill label={`Payment: ${order.paymentStatus}`} colorMap={{ [`Payment: ${order.paymentStatus}`]: paymentStatusColor[order.paymentStatus] }} />
        </div>
        {order.invoiceUrl && (
          <a
            href={order.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#323232] text-[#DDD0C8] hover:bg-[#1F1F1F]"
          >
            <Receipt size={13} /> View Invoice / Receipt
          </a>
        )}
      </div>

      {/* Order & Workshop Information */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#323232]/5 border border-[#323232]/12">
        <InfoRow icon={<FileText size={14} />} label="Purchase Order ID" value={order.id} mono />
        <InfoRow icon={<Calendar size={14} />} label="Order Date" value={formatDate(order.orderDate || order.createdAt)} />
        <InfoRow icon={<Building2 size={14} />} label="Workshop Name" value={order.workshopName || '—'} />
        {order.requirementId && <InfoRow icon={<FileText size={14} />} label="Requirement ID" value={order.requirementId} mono />}
        {order.workshopAddress && <InfoRow icon={<MapPin size={14} />} label="Workshop Address" value={order.workshopAddress} />}
        {order.workshopPhone && <InfoRow icon={<Phone size={14} />} label="Workshop Phone" value={order.workshopPhone} />}
        {order.workshopEmail && <InfoRow icon={<Mail size={14} />} label="Workshop Email" value={order.workshopEmail} />}
        {order.workshopGstin && <InfoRow icon={<FileText size={14} />} label="Workshop GSTIN" value={order.workshopGstin} mono />}
        {order.invoiceNumber && <InfoRow icon={<Receipt size={14} />} label="Invoice / Receipt No." value={order.invoiceNumber} mono />}
      </div>

      {/* Delivery & Completion Information */}
      {(order.deliveryAddress || order.deliveryDate || order.deliveryStatus || order.trackingNumber || order.completionDate) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#323232]/5 border border-[#323232]/12">
          {order.deliveryAddress && <InfoRow icon={<MapPin size={14} />} label="Delivery Information / Location" value={order.deliveryAddress} />}
          {order.deliveryDate && <InfoRow icon={<Truck size={14} />} label="Delivery Date" value={formatDate(order.deliveryDate)} />}
          {order.deliveryStatus && <InfoRow icon={<Truck size={14} />} label="Delivery Status" value={order.deliveryStatus} />}
          {order.trackingNumber && <InfoRow icon={<FileText size={14} />} label="Tracking Reference" value={order.trackingNumber} mono />}
          {order.completionDate && <InfoRow icon={<CheckCircle2 size={14} />} label="Order Completion Date" value={formatDate(order.completionDate)} />}
        </div>
      )}

      {/* Complete Items Table */}
      <div>
        <h3 className="text-sm font-bold text-[#323232] mb-2">Items Purchased</h3>
        <div className="overflow-x-auto rounded-xl border border-[#323232]/15">
          <table className="glass-table w-full text-xs">
            <thead>
              <tr>
                <th>Item</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.length > 0 ? (
                order.items.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <p className="font-medium text-[#323232]">{item.name}</p>
                      {item.description && item.description !== item.name && (
                        <p className="text-[11px] text-glass-dim mt-0.5">{item.description}</p>
                      )}
                    </td>
                    <td className="text-right">{item.quantity}</td>
                    <td className="text-right">{formatCurrency(item.unitPrice)}</td>
                    <td className="text-right font-semibold text-[#323232]">
                      {formatCurrency(item.total || item.quantity * item.unitPrice)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-glass-dim">
                    No item breakdown recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pricing Summary */}
      <div className="p-4 rounded-xl bg-[#323232]/5 border border-[#323232]/12 space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-glass-dim">Subtotal</span>
          <span className="font-medium text-[#323232]">{formatCurrency(order.subtotal)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-glass-dim">Taxes {order.gstRate ? `(${order.gstRate}% GST)` : ''}</span>
          <span className="font-medium text-[#323232]">{formatCurrency(order.tax)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold border-t border-[#323232]/15 pt-2 text-[#323232]">
          <span>Final Amount</span>
          <span>{formatCurrency(order.totalAmount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-emerald-800 font-medium">Paid Amount</span>
          <span className="text-emerald-800 font-semibold">{formatCurrency(order.paidAmount)}</span>
        </div>
        <div className={cn('flex justify-between text-sm font-semibold', order.balance > 0 ? 'text-red-800' : 'text-emerald-800')}>
          <span>Outstanding Balance</span>
          <span>{formatCurrency(order.balance)}</span>
        </div>
      </div>

      {/* Verified Payment Transaction History */}
      <div>
        <h3 className="text-sm font-bold text-[#323232] mb-2 flex items-center gap-1.5">
          <CreditCard size={14} /> Payment Transaction History
        </h3>
        {order.payments.length > 0 ? (
          <div className="space-y-2">
            {order.payments.map((txn, idx) => (
              <div
                key={txn.id || idx}
                className="p-3 rounded-xl bg-[#323232]/5 border border-[#323232]/12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-[#323232]">
                    {txn.type === 'refund' ? 'Refund' : 'Payment'} · {txn.date ? formatDate(txn.date) : 'Date N/A'}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-glass-dim mt-0.5">
                    {txn.method && <span>Method: {txn.method}</span>}
                    {txn.reference && <span className="font-mono">Ref: {txn.reference}</span>}
                    <span className="font-mono">ID: {txn.id}</span>
                  </div>
                </div>
                <p className={cn('text-sm font-bold', txn.type === 'refund' ? 'text-red-800' : 'text-emerald-800')}>
                  {txn.type === 'refund' ? '-' : '+'}
                  {formatCurrency(txn.amount)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-4 text-center text-xs text-glass-dim rounded-xl border border-[#323232]/12">
            No verified payment transactions recorded yet.
          </p>
        )}
      </div>

      {/* Notes */}
      {order.notes && (
        <div className="p-3.5 rounded-xl bg-[#323232]/5 border border-[#323232]/12">
          <h3 className="text-xs font-bold text-[#323232] mb-1">Order Notes</h3>
          <p className="text-xs text-glass-dim">{order.notes}</p>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Utility sub-component                                              */
/* ------------------------------------------------------------------ */

function InfoRow({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-glass-dim">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] text-glass-dim">{label}</p>
        <p className={cn('text-xs font-semibold text-[#323232] break-words', mono && 'font-mono')}>{value}</p>
      </div>
    </div>
  )
}
