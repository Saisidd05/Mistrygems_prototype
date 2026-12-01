import jwt from 'jsonwebtoken'
import { getDatabase, getIndustryDatabase } from '../db/mongodb.js'

const JWT_SECRET = process.env.JWT_SECRET || 'mistry-gems-local-secret-key-12345'

function industryUserFromRequest(req) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET)
    const accountType =
      payload.accountType === 'industry' ||
      String(payload.role || '').toLowerCase().includes('industry')
        ? 'industry'
        : 'workshop'
    if (accountType !== 'industry' || typeof payload.id !== 'string') return null
    return {
      id: payload.id,
      companyId: String(payload.companyId || payload.id),
      name: String(payload.name || ''),
      email: String(payload.email || ''),
    }
  } catch {
    return null
  }
}

function normalizeOrderStatus(rawStatus) {
  const value = String(rawStatus || '').trim().toLowerCase()
  if (value === 'completed' || value === 'closed' || value === 'done') return 'Completed'
  if (value === 'delivered' || value === 'dispatched') return 'Delivered'
  if (value === 'cancelled' || value === 'canceled' || value === 'rejected') return 'Cancelled'
  return 'Processing'
}

function normalizePayments(order) {
  if (!Array.isArray(order.payments)) return []
  return order.payments
    .filter(txn => txn && typeof txn === 'object')
    .map((txn, idx) => ({
      id: String(txn.id || `PAY-${order.id || 'ORD'}-${idx + 1}`),
      date: txn.date || txn.paidAt || txn.createdAt || order.orderDate || order.createdAt || '',
      amount: Number(txn.amount) || 0,
      method: txn.method ? String(txn.method) : undefined,
      reference: txn.reference ? String(txn.reference) : undefined,
      type: txn.type === 'refund' ? 'refund' : 'payment',
      verified: txn.verified !== false,
    }))
}

function computePaymentSummary(order, totalAmount) {
  const payments = normalizePayments(order)
  const verifiedTxns = payments.filter(txn => txn.verified !== false)

  let paidAmount = 0
  let refundedAmount = 0

  if (verifiedTxns.length > 0) {
    for (const txn of verifiedTxns) {
      if (txn.type === 'refund') {
        refundedAmount += Math.max(0, txn.amount)
      } else {
        paidAmount += Math.max(0, txn.amount)
      }
    }
    paidAmount = Math.max(0, paidAmount - refundedAmount)
  } else if (typeof order.paidAmount === 'number' && Number.isFinite(order.paidAmount) && order.paidAmount > 0) {
    // Preserve verified historical paidAmount from legacy records
    paidAmount = order.paidAmount
  }

  const balance = Math.max(0, totalAmount - paidAmount)

  // Payment status must strictly reflect verified payment records (never auto-mark Paid on delivery/completion)
  let paymentStatus = 'Pending'
  const rawPaymentStatus = String(order.paymentStatus || '').trim().toLowerCase()
  if (rawPaymentStatus === 'refunded' || (refundedAmount > 0 && paidAmount === 0)) {
    paymentStatus = 'Refunded'
  } else if (totalAmount > 0 && paidAmount >= totalAmount) {
    paymentStatus = 'Paid'
  } else if (paidAmount > 0) {
    paymentStatus = 'Partial'
  } else {
    paymentStatus = 'Pending'
  }

  return { payments, paidAmount, balance, paymentStatus }
}

function normalizeItems(order) {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items.map(item => {
      const quantity = Number(item.quantity) || 1
      const unitPrice = Number(item.unitPrice ?? item.unitCost ?? item.price) || 0
      const total = Number(item.total ?? quantity * unitPrice) || 0
      return {
        name: String(item.name || item.description || item.title || 'Order Item'),
        description: item.description ? String(item.description) : undefined,
        quantity,
        unitPrice,
        total,
      }
    })
  }
  if (order.requirementTitle || order.description || order.jobTitle) {
    const quantity = Number(order.quantity) || 1
    const unitPrice = Number(order.unitCost ?? order.unitPrice ?? order.subtotal ?? order.totalAmount) || 0
    const total = Number(order.subtotal ?? quantity * unitPrice) || 0
    return [{
      name: String(order.requirementTitle || order.jobTitle || order.description),
      description: order.description ? String(order.description) : undefined,
      quantity,
      unitPrice,
      total,
    }]
  }
  return []
}

function normalizePurchaseOrder(order, workshopMap) {
  const items = normalizeItems(order)
  const itemsSubtotal = items.reduce((sum, item) => sum + item.total, 0)
  const subtotal = Number.isFinite(Number(order.subtotal)) ? Number(order.subtotal) : itemsSubtotal
  const tax = Number.isFinite(Number(order.tax ?? order.gstAmount)) ? Number(order.tax ?? order.gstAmount) : 0
  const totalAmount = Number.isFinite(Number(order.totalAmount ?? order.grandTotal))
    ? Number(order.totalAmount ?? order.grandTotal)
    : subtotal + tax

  const { payments, paidAmount, balance, paymentStatus } = computePaymentSummary(order, totalAmount)
  const orderStatus = normalizeOrderStatus(order.orderStatus || order.status)
  const workshopInfo = order.workshopId ? workshopMap.get(order.workshopId) : null

  return {
    id: String(order.id),
    workshopId: order.workshopId ? String(order.workshopId) : undefined,
    workshopName: String(order.workshopName || workshopInfo?.name || 'Workshop'),
    workshopEmail: order.workshopEmail || workshopInfo?.email || undefined,
    workshopPhone: order.workshopPhone || workshopInfo?.phone || undefined,
    workshopAddress: order.workshopAddress || workshopInfo?.address || undefined,
    workshopGstin: order.workshopGstin || workshopInfo?.gstin || undefined,
    orderDate: String(order.orderDate || order.createdAt || new Date().toISOString()),
    createdAt: String(order.createdAt || order.orderDate || new Date().toISOString()),
    items,
    subtotal,
    tax,
    gstRate: Number.isFinite(Number(order.gstRate)) ? Number(order.gstRate) : undefined,
    totalAmount,
    paidAmount,
    balance,
    paymentStatus,
    orderStatus,
    payments,
    deliveryAddress: order.deliveryAddress || order.deliveryLocation || undefined,
    deliveryDate: order.deliveryDate || undefined,
    deliveryStatus: order.deliveryStatus || undefined,
    trackingNumber: order.trackingNumber || undefined,
    completionDate: order.completionDate || (orderStatus === 'Completed' ? order.updatedAt : undefined),
    invoiceNumber: order.invoiceNumber || undefined,
    invoiceUrl: order.invoiceUrl || undefined,
    notes: order.notes || undefined,
    requirementId: order.requirementId || undefined,
    quotationId: order.quotationId || undefined,
    companyName: order.companyName || order.industryCompanyName || undefined,
  }
}

export default async function handler(req, res) {
  const user = industryUserFromRequest(req)
  if (!user) {
    return res.status(403).json({ error: 'Industry authorization is required.' })
  }

  try {
    const industryDb = await getIndustryDatabase()
    const workshopDb = await getDatabase()
    const purchaseOrdersCol = industryDb.collection('purchaseOrders')
    const ownershipFilter = { $or: [{ companyId: user.companyId }, { ownerId: user.id }] }

    if (req.method === 'GET') {
      // 1. Existing records in industryDb.purchaseOrders
      const existingOrders = await purchaseOrdersCol
        .find(ownershipFilter)
        .sort({ createdAt: -1 })
        .toArray()

      // 2. Legacy records in workshopDb.industryPurchaseOrders (if any exist from /api/data?collection=industryPurchaseOrders)
      const legacyOrders = await workshopDb
        .collection('industryPurchaseOrders')
        .find(ownershipFilter)
        .sort({ createdAt: -1 })
        .toArray()

      const existingIds = new Set(existingOrders.map(o => String(o.id)))
      const legacyToMigrate = legacyOrders.filter(o => o.id && !existingIds.has(String(o.id)))
      if (legacyToMigrate.length > 0) {
        const docs = legacyToMigrate.map(({ _id, ...rest }) => ({
          ...rest,
          companyId: rest.companyId || user.companyId,
          ownerId: rest.ownerId || user.id,
        }))
        await purchaseOrdersCol.insertMany(docs)
        existingOrders.push(...docs)
        for (const doc of docs) existingIds.add(String(doc.id))
      }

      // 3. Historical accepted quotations that predate automatic PO creation
      const [acceptedQuotations, requirements] = await Promise.all([
        industryDb.collection('quotations')
          .find({ industryCompanyId: user.companyId, status: 'Accepted' })
          .sort({ createdAt: -1 })
          .toArray(),
        industryDb.collection('requirements')
          .find({ companyId: user.companyId })
          .toArray(),
      ])

      const reqById = new Map(requirements.map(r => [String(r.id), r]))
      const coveredQuotationIds = new Set(
        existingOrders.filter(o => o.quotationId).map(o => String(o.quotationId))
      )

      const ordersFromQuotations = []
      for (const quote of acceptedQuotations) {
        if (coveredQuotationIds.has(String(quote.id))) continue
        const linkedReq = reqById.get(String(quote.requirementId))
        const orderId = `PO-${String(quote.id).replace(/^QUO-/, '')}`
        if (existingIds.has(orderId)) continue

        const newOrderDoc = {
          id: orderId,
          companyId: user.companyId,
          ownerId: user.id,
          companyName: quote.industryCompanyName || user.name || 'Industry Account',
          workshopId: quote.workshopId,
          workshopName: quote.workshopName,
          requirementId: quote.requirementId,
          quotationId: quote.id,
          orderDate: linkedReq?.acceptedAt || quote.createdAt || new Date().toISOString(),
          createdAt: linkedReq?.acceptedAt || quote.createdAt || new Date().toISOString(),
          items: [
            {
              name: quote.requirementTitle || quote.description || 'Custom Manufacturing Order',
              description: quote.description || '',
              quantity: Number(quote.quantity) || 1,
              unitPrice: Number(quote.unitCost) || 0,
              total: Number(quote.subtotal) || (Number(quote.quantity) || 1) * (Number(quote.unitCost) || 0),
            },
          ],
          subtotal: Number(quote.subtotal) || 0,
          tax: Number(quote.gstAmount) || 0,
          gstRate: Number(quote.gstRate) || 0,
          totalAmount: Number(quote.grandTotal) || Number(quote.subtotal) || 0,
          paidAmount: 0,
          balance: Number(quote.grandTotal) || Number(quote.subtotal) || 0,
          paymentStatus: 'Pending',
          orderStatus: linkedReq?.status === 'Closed' ? 'Completed' : 'Processing',
          payments: [],
          deliveryAddress: linkedReq?.deliveryLocation || '',
          deliveryDate: linkedReq?.deliveryDate || '',
          notes: quote.notes || '',
        }
        ordersFromQuotations.push(newOrderDoc)
        existingIds.add(orderId)
      }

      if (ordersFromQuotations.length > 0) {
        await purchaseOrdersCol.insertMany(ordersFromQuotations)
        existingOrders.push(...ordersFromQuotations)
      }

      // 4. Enrich workshop details from users collection (if available)
      const workshopIds = Array.from(new Set(existingOrders.map(o => o.workshopId).filter(Boolean)))
      const workshopMap = new Map()
      if (workshopIds.length > 0) {
        const workshops = await workshopDb
          .collection('users')
          .find({ id: { $in: workshopIds } })
          .toArray()
        for (const ws of workshops) {
          workshopMap.set(ws.id, {
            name: ws.workshopName || ws.workshop?.name || ws.name,
            email: ws.email,
            phone: ws.phone || ws.mobile || ws.phoneNumber,
            address: ws.workshopAddress || ws.workshop?.address,
            gstin: ws.gstin,
          })
        }
      }

      const normalized = existingOrders.map(order => normalizePurchaseOrder(order, workshopMap))
      normalized.sort((a, b) => new Date(b.orderDate || b.createdAt).getTime() - new Date(a.orderDate || a.createdAt).getTime())
      return res.status(200).json(normalized)
    }

    if (req.method === 'POST') {
      const body = req.body?.document || req.body || {}
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Purchase order payload is required.' })
      }
      const { _id, ownerId, companyId, ...safe } = body
      const id = String(safe.id || `PO-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`)
      const items = normalizeItems(safe)
      const subtotal = Number.isFinite(Number(safe.subtotal))
        ? Number(safe.subtotal)
        : items.reduce((s, item) => s + item.total, 0)
      const tax = Number.isFinite(Number(safe.tax)) ? Number(safe.tax) : 0
      const totalAmount = Number.isFinite(Number(safe.totalAmount)) ? Number(safe.totalAmount) : subtotal + tax
      const { payments, paidAmount, balance, paymentStatus } = computePaymentSummary(safe, totalAmount)

      const doc = {
        ...safe,
        id,
        companyId: user.companyId,
        ownerId: user.id,
        companyName: safe.companyName || user.name || 'Industry Account',
        items,
        subtotal,
        tax,
        totalAmount,
        payments,
        paidAmount,
        balance,
        paymentStatus,
        orderStatus: normalizeOrderStatus(safe.orderStatus || safe.status),
        orderDate: safe.orderDate || new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
      await purchaseOrdersCol.insertOne(doc)
      const { _id: insertedId, ...saved } = doc
      return res.status(201).json(saved)
    }

    if (req.method === 'PUT') {
      const { id, orderStatus, payment, updates } = req.body || {}
      if (!id || typeof id !== 'string') {
        return res.status(400).json({ error: 'Order id is required.' })
      }
      const existing = await purchaseOrdersCol.findOne({ id, ...ownershipFilter })
      if (!existing) {
        return res.status(404).json({ error: 'Purchase order not found.' })
      }

      const patch = {}
      if (updates && typeof updates === 'object') {
        const { _id, id: ignoredId, ownerId, companyId, ...safeUpdates } = updates
        Object.assign(patch, safeUpdates)
      }
      if (orderStatus) {
        patch.orderStatus = normalizeOrderStatus(orderStatus)
        if (patch.orderStatus === 'Completed' && !existing.completionDate && !patch.completionDate) {
          patch.completionDate = new Date().toISOString()
        }
      }

      let nextPayments = normalizePayments(existing)
      if (payment && typeof payment === 'object') {
        const amount = Number(payment.amount)
        if (!Number.isFinite(amount) || amount <= 0) {
          return res.status(400).json({ error: 'A valid positive payment amount is required.' })
        }
        nextPayments = [
          ...nextPayments,
          {
            id: `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
            date: payment.date || new Date().toISOString(),
            amount,
            method: payment.method ? String(payment.method).trim() : undefined,
            reference: payment.reference ? String(payment.reference).trim() : undefined,
            type: payment.type === 'refund' ? 'refund' : 'payment',
            verified: true,
          },
        ]
      }

      const merged = { ...existing, ...patch, payments: nextPayments }
      const totalAmount = Number(merged.totalAmount) || 0
      const summary = computePaymentSummary(merged, totalAmount)
      patch.payments = summary.payments
      patch.paidAmount = summary.paidAmount
      patch.balance = summary.balance
      patch.paymentStatus = summary.paymentStatus
      patch.updatedAt = new Date().toISOString()

      const result = await purchaseOrdersCol.findOneAndUpdate(
        { id, ...ownershipFilter },
        { $set: patch },
        { returnDocument: 'after' }
      )
      const doc = result?.value ?? result
      if (!doc) return res.status(404).json({ error: 'Purchase order not found.' })
      return res.status(200).json(normalizePurchaseOrder(doc, new Map()))
    }

    res.setHeader('Allow', 'GET, POST, PUT')
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    console.error('Purchase history request failed:', error)
    return res.status(503).json({ error: 'Purchase history service is unavailable.' })
  }
}
