import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getAccountType, useAuth } from './AuthContext'
import { database } from '../lib/database'
import { generateId } from '../lib/utils'
import type { Customer, FinishedGood, Invoice, Job, Notification, NotificationPurpose, Quotation, RawMaterial } from '../lib/data'

function formatDeliveryLabel(dateStr?: string) {
  if (!dateStr) return ''
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function emitBrandedPopup(detail: {
  id?: string
  purpose: NotificationPurpose
  title: string
  message: string
  processStage?: string
  deliveryDate?: string
  route?: string
  actionLabel?: string
}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('mistry-branded-notification', { detail }))
}

interface AppDataContextType {
  jobs: Job[]; addJob: (value: Omit<Job, 'id' | 'createdAt'>) => void; updateJob: (id: string, value: Partial<Job>) => void; deleteJob: (id: string) => void
  customers: Customer[]; addCustomer: (value: Omit<Customer, 'id'>) => Promise<void>; updateCustomer: (id: string, value: Partial<Customer>) => void; deleteCustomer: (id: string) => void
  notifications: Notification[]; markNotificationRead: (id: string) => void; markAllRead: () => void; deleteNotification: (id: string) => void
  invoices: Invoice[]; addInvoice: (value: Omit<Invoice, 'id' | 'createdAt'>) => void; updateInvoice: (id: string, value: Partial<Invoice>) => Promise<void>
  rawMaterials: RawMaterial[]; finishedGoods: FinishedGood[]; addRawMaterial: (value: Omit<RawMaterial, 'id' | 'status'>) => void; updateRawMaterial: (id: string, value: Partial<RawMaterial>) => void; deleteRawMaterial: (id: string) => void
  quotations: Quotation[]; addQuotation: (value: Omit<Quotation, 'id' | 'createdAt'>) => Promise<void>
  loading: boolean
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined)
const id = (prefix: string) => generateId(prefix)
const stockStatus = (value: Pick<RawMaterial, 'currentStock' | 'reorderLevel'>): RawMaterial['status'] => value.currentStock <= 0 ? 'Out of Stock' : value.currentStock < value.reorderLevel ? 'Low Stock' : 'OK'

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [jobs, setJobs] = useState<Job[]>([]); const [customers, setCustomers] = useState<Customer[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([]); const [invoices, setInvoices] = useState<Invoice[]>([])
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]); const [finishedGoods, setFinishedGoods] = useState<FinishedGood[]>([]); const [quotations, setQuotations] = useState<Quotation[]>([])

  useEffect(() => {
    if (!isAuthenticated || getAccountType(user) !== 'workshop') { setJobs([]); setCustomers([]); setNotifications([]); setInvoices([]); setRawMaterials([]); setFinishedGoods([]); setQuotations([]); return }
    let active = true; setLoading(true)
    const load = (): Promise<void> => Promise.all([
      database.list<Job>('jobs'), database.list<Customer>('customers'),
      database.list<Notification>('notifications'), database.list<Invoice>('invoices'), database.list<RawMaterial>('rawMaterials'), database.list<FinishedGood>('finishedGoods'), database.list<Quotation>('quotations'),
    ]).then(([nextJobs, nextCustomers, nextNotifications, nextInvoices, nextMaterials, nextGoods, nextQuotations]) => {
      if (!active) return
      const realNotifications = nextNotifications.filter(n => n.id !== 'NTF-1001' && n.id !== 'NTF-1002')
      setJobs(nextJobs); setCustomers(nextCustomers); setNotifications(realNotifications); setInvoices(nextInvoices); setRawMaterials(nextMaterials); setFinishedGoods(nextGoods); setQuotations(nextQuotations)
    }).catch(error => console.error('Unable to load private workspace data:', error)).finally(() => active && setLoading(false))
    void load()
    const refreshTimer = window.setInterval(load, 30000)
    return () => { active = false; window.clearInterval(refreshTimer) }
  }, [isAuthenticated, user])

  const create = <T extends { id: string }>(collection: Parameters<typeof database.create>[0], value: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => { void database.create(collection, value).then(saved => setter(current => [...current, saved])).catch(error => console.error(`Unable to create ${collection}:`, error)) }
  const update = <T extends { id: string }>(collection: Parameters<typeof database.update>[0], recordId: string, value: Partial<T>, setter: React.Dispatch<React.SetStateAction<T[]>>) => { void database.update(collection, recordId, value).then(saved => setter(current => current.map(item => item.id === recordId ? saved : item))).catch(error => console.error(`Unable to update ${collection}:`, error)) }
  const remove = <T extends { id: string }>(collection: Parameters<typeof database.remove>[0], recordId: string, setter: React.Dispatch<React.SetStateAction<T[]>>) => { void database.remove(collection, recordId).then(() => setter(current => current.filter(item => item.id !== recordId))).catch(error => console.error(`Unable to delete ${collection}:`, error)) }

  const pushNotification = useCallback((
    payload: {
      purpose: NotificationPurpose
      title: string
      message: string
      type: Notification['type']
      processStage?: string
      deliveryDate?: string
      route?: string
      actionLabel?: string
    }
  ) => {
    const newNotif: Notification = {
      id: id('NOT'),
      title: payload.title,
      message: payload.message,
      purpose: payload.purpose,
      processStage: payload.processStage,
      deliveryDate: payload.deliveryDate,
      route: payload.route,
      type: payload.type,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      read: false,
      group: 'Today',
      channel: 'in-app',
    }
    create('notifications', newNotif, setNotifications)
    emitBrandedPopup({
      id: `app-${newNotif.id}`,
      purpose: payload.purpose,
      title: payload.title,
      message: payload.message,
      processStage: payload.processStage,
      deliveryDate: payload.deliveryDate,
      route: payload.route,
      actionLabel: payload.actionLabel,
    })
  }, [])

  const addJob = useCallback((value: Omit<Job, 'id' | 'createdAt'>) => {
    const newJob = { ...value, id: id('JOB'), createdAt: new Date().toISOString() }
    create('jobs', newJob, setJobs)
    const deliveryLabel = formatDeliveryLabel(value.deadline)
    pushNotification({
      purpose: 'Job Process',
      title: `New Job Created — ${value.customer}`,
      message: `${value.description || 'Manufacturing order'} scheduled (${value.priority} priority).`,
      type: 'info',
      processStage: value.status || 'New',
      deliveryDate: deliveryLabel || undefined,
      route: '/workshop/jobs',
      actionLabel: 'Track Job →',
    })
  }, [pushNotification])

  const updateJob = useCallback((recordId: string, value: Partial<Job>) => {
    const existing = jobs.find(item => item.id === recordId)
    update('jobs', recordId, value, setJobs)
    if (!existing) return
    const statusChanged = Boolean(value.status && value.status !== existing.status)
    const deadlineChanged = Boolean(value.deadline && value.deadline !== existing.deadline)
    if (statusChanged || deadlineChanged) {
      const nextStatus = value.status || existing.status
      const deliveryLabel = formatDeliveryLabel(value.deadline || existing.deadline)
      const isDeliveryUpdate = deadlineChanged && !statusChanged
      pushNotification({
        purpose: isDeliveryUpdate || nextStatus === 'Completed' ? 'Delivery Update' : 'Job Process',
        title: nextStatus === 'Completed'
          ? `Job Completed & Ready for Delivery — ${existing.customer}`
          : isDeliveryUpdate
          ? `Delivery Date Updated — ${existing.customer}`
          : `Job Stage: ${nextStatus} — ${existing.customer}`,
        message: `${existing.description || existing.id} is now in "${nextStatus}"${deliveryLabel ? ` · Expected delivery: ${deliveryLabel}` : ''}.`,
        type: nextStatus === 'Completed' ? 'success' : 'info',
        processStage: nextStatus,
        deliveryDate: deliveryLabel || undefined,
        route: '/workshop/jobs',
        actionLabel: 'Track Job →',
      })
    }
  }, [jobs, pushNotification])
  const deleteJob = useCallback((recordId: string) => remove('jobs', recordId, setJobs), [])
  const addCustomer = useCallback(async (value: Omit<Customer, 'id'>) => {
    const saved = await database.create('customers', { ...value, id: id('CUST') })
    setCustomers(current => [...current, saved])
  }, []); const updateCustomer = useCallback((recordId: string, value: Partial<Customer>) => update('customers', recordId, value, setCustomers), []); const deleteCustomer = useCallback((recordId: string) => remove('customers', recordId, setCustomers), [])
  const markNotificationRead = useCallback((recordId: string) => {
    setNotifications(current => current.map(item => item.id === recordId ? { ...item, read: true } : item))
    update('notifications', recordId, { read: true }, setNotifications)
  }, [])
  const markAllRead = useCallback(() => {
    const unreadItems = notifications.filter(item => !item.read)
    setNotifications(current => current.map(item => ({ ...item, read: true })))
    unreadItems.forEach(item => update('notifications', item.id, { read: true }, setNotifications))
  }, [notifications])
  const deleteNotification = useCallback((recordId: string) => remove('notifications', recordId, setNotifications), [])
  const addInvoice = useCallback((value: Omit<Invoice, 'id' | 'createdAt'>) => {
    create('invoices', { ...value, id: id('INV'), createdAt: new Date().toISOString() }, setInvoices)
    const dueLabel = formatDeliveryLabel(value.dueDate)
    pushNotification({
      purpose: 'Invoice & Billing',
      title: `Invoice Generated — ${value.customer}`,
      message: `Invoice for ₹${Number(value.amount || 0).toLocaleString('en-IN')} (${value.status})${dueLabel ? ` · Due ${dueLabel}` : ''}.`,
      type: 'info',
      processStage: value.status,
      deliveryDate: dueLabel || undefined,
      route: '/workshop/invoices',
      actionLabel: 'View Invoices →',
    })
  }, [pushNotification])
  const updateInvoice = useCallback(async (recordId: string, value: Partial<Invoice>) => {
    const existing = invoices.find(item => item.id === recordId)
    const saved = await database.update<Invoice>('invoices', recordId, value)
    setInvoices(current => current.map(item => item.id === recordId ? saved : item))
    if (existing && value.status && value.status !== existing.status) {
      pushNotification({
        purpose: 'Invoice & Billing',
        title: `Invoice ${value.status} — ${existing.customer}`,
        message: `Invoice #${existing.id} (₹${Number(existing.amount || 0).toLocaleString('en-IN')}) marked as ${value.status}.`,
        type: value.status === 'Paid' ? 'success' : value.status === 'Overdue' ? 'warning' : 'info',
        processStage: value.status,
        deliveryDate: formatDeliveryLabel(existing.dueDate) || undefined,
        route: '/workshop/invoices',
        actionLabel: 'View Invoices →',
      })
    }
  }, [invoices, pushNotification])
  const addRawMaterial = useCallback((value: Omit<RawMaterial, 'id' | 'status'>) => create('rawMaterials', { ...value, id: id('RM'), status: stockStatus(value) }, setRawMaterials), [])
  const updateRawMaterial = useCallback((recordId: string, value: Partial<RawMaterial>) => {
    const current = rawMaterials.find(item => item.id === recordId)
    if (!current) return
    const nextStatus = stockStatus({ ...current, ...value })
    update('rawMaterials', recordId, { ...value, status: nextStatus }, setRawMaterials)
    if (nextStatus !== 'OK' && nextStatus !== current.status) {
      pushNotification({
        purpose: 'Inventory Alert',
        title: `${nextStatus}: ${current.name}`,
        message: `Current stock is ${value.currentStock ?? current.currentStock} ${current.unit} (reorder level: ${value.reorderLevel ?? current.reorderLevel}).`,
        type: nextStatus === 'Out of Stock' ? 'error' : 'warning',
        processStage: nextStatus,
        route: '/workshop/inventory',
        actionLabel: 'Check Inventory →',
      })
    }
  }, [rawMaterials, pushNotification])
  const deleteRawMaterial = useCallback((recordId: string) => remove('rawMaterials', recordId, setRawMaterials), [])
  const addQuotation = useCallback(async (value: Omit<Quotation, 'id' | 'createdAt'>) => {
    const saved = await database.create('quotations', { ...value, id: id('QOT'), createdAt: new Date().toISOString() })
    setQuotations(current => [...current, saved])
    pushNotification({
      purpose: 'Quotation',
      title: `Quotation Created — ${value.customer}`,
      message: `${value.description} · ₹${Number(value.amount || 0).toLocaleString('en-IN')} (${value.status}).`,
      type: 'success',
      processStage: value.status,
      route: '/workshop/quotations',
      actionLabel: 'View Quotations →',
    })
  }, [pushNotification])

  return <AppDataContext.Provider value={{ jobs, addJob, updateJob, deleteJob, customers, addCustomer, updateCustomer, deleteCustomer, notifications, markNotificationRead, markAllRead, deleteNotification, invoices, addInvoice, updateInvoice, rawMaterials, finishedGoods, addRawMaterial, updateRawMaterial, deleteRawMaterial, quotations, addQuotation, loading }}>{children}</AppDataContext.Provider>
}
export function useAppData() { const ctx = useContext(AppDataContext); if (!ctx) throw new Error('useAppData must be used inside AppDataProvider'); return ctx }
