import jwt from 'jsonwebtoken'
import { getDatabase } from '../db/mongodb.js'

const JWT_SECRET = process.env.JWT_SECRET || 'mistry-gems-local-secret-key-12345'

const allowedCollections = new Set([
  'customers',
  'finishedGoods',
  'invoices',
  'jobs',
  'notifications',
  'quotations',
  'rawMaterials',
  'industryRequirements',
  'industryQuotations',
  'industryPurchaseOrders',
  'industryVendors',
  'industryNotifications',
])
const industryCollections = new Set(['industryRequirements', 'industryQuotations', 'industryPurchaseOrders', 'industryVendors', 'industryNotifications'])

function withoutMongoId(document) {
  const { _id, ...data } = document
  return data
}

function getCollectionName(req) {
  const value = Array.isArray(req.query.collection) ? req.query.collection[0] : req.query.collection
  return typeof value === 'string' && allowedCollections.has(value) ? value : null
}

function customerValidation(document) {
  const name = typeof document.name === 'string' ? document.name.trim() : ''
  const email = typeof document.email === 'string' ? document.email.trim().toLowerCase() : ''
  const phone = typeof document.phone === 'string' ? document.phone.replace(/\D/g, '') : ''
  const address = typeof document.address === 'string' ? document.address.trim() : ''
  const city = typeof document.city === 'string' ? document.city.trim() : ''
  const state = typeof document.state === 'string' ? document.state.trim() : ''
  const pinCode = typeof document.pinCode === 'string' ? document.pinCode.trim() : ''
  if (name.length < 2) return { error: 'Customer full name is required.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'A valid customer email address is required.' }
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: 'Enter a valid 10-digit Indian mobile number.' }
  if (address.length < 3) return { error: 'Customer address is required.' }
  if (city.length < 2) return { error: 'Customer city is required.' }
  if (state.length < 2) return { error: 'Customer state is required.' }
  if (!/^\d{6}$/.test(pinCode)) return { error: 'PIN code must contain exactly 6 digits.' }
  return { value: { ...document, name, email, phone, address, city, state, pinCode, company: typeof document.company === 'string' ? document.company.trim() : '' } }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, POST, PUT, DELETE, OPTIONS')
    return res.status(204).end()
  }

  const collectionName = getCollectionName(req)
  if (!collectionName) {
    return res.status(400).json({ error: 'A valid collection query parameter is required.' })
  }

  // Owner identity must only come from a valid, signed JWT.
  let userId
  let accountType = 'workshop'
  let companyId
  const authHeader = req.headers['authorization']
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    try {
      const decoded = jwt.verify(token, JWT_SECRET)
      userId = decoded.id
      companyId = decoded.companyId || decoded.id
      accountType = decoded.accountType === 'industry' || decoded.accountType === 'workshop' ? decoded.accountType : null
      if (!accountType) return res.status(401).json({ error: 'Authentication token has no valid account role.' })
    } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' })
    }
  }

  if (!userId || typeof userId !== 'string') {
    return res.status(401).json({ error: 'A valid authentication token is required.' })
  }

  const isIndustryCollection = industryCollections.has(collectionName)
  if (accountType === 'industry' && !isIndustryCollection) {
    return res.status(403).json({ error: 'Workshop data is not available to Industry accounts.' })
  }
  if (accountType !== 'industry' && isIndustryCollection) return res.status(403).json({ error: 'Industry data is not available to Workshop accounts.' })

  try {
    const database = await getDatabase()
    const collection = database.collection(collectionName)

    if (req.method === 'GET') {
      // Return only documents owned by the authenticated user.
      const ownershipFilter = isIndustryCollection ? { companyId: String(companyId) } : { ownerId: String(userId) }
      const documents = await collection.find(ownershipFilter).sort({ createdAt: -1 }).toArray()
      return res.status(200).json(documents.map(withoutMongoId))
    }

    if (req.method === 'POST') {
      const document = req.body?.document
      if (!document || typeof document !== 'object' || Array.isArray(document)) {
        return res.status(400).json({ error: 'A document object is required.' })
      }

      const { _id, ...safeDocument } = document
      if (collectionName === 'customers') {
        const validation = customerValidation(safeDocument)
        if (validation.error) return res.status(400).json({ error: validation.error })
        Object.assign(safeDocument, validation.value)
        const duplicate = await collection.findOne({ ownerId: String(userId), $or: [{ email: safeDocument.email }, { phone: safeDocument.phone }] })
        if (duplicate) return res.status(409).json({ error: 'A customer with this email address or mobile number already exists.' })
      }
      // Enforce ownership so shared/sample documents are not created.
      safeDocument.ownerId = String(userId)
      if (isIndustryCollection) safeDocument.companyId = String(companyId)
      safeDocument.createdAt = new Date().toISOString()
      await collection.insertOne(safeDocument)
      return res.status(201).json(safeDocument)
    }

    if (req.method === 'PUT') {
      const { id, updates } = req.body || {}
      if (!id || !updates || typeof updates !== 'object' || Array.isArray(updates)) {
        return res.status(400).json({ error: 'An id and updates object are required.' })
      }

      const { _id, id: ignoredId, ownerId: ignoredOwnerId, ...safeUpdates } = updates
      // Only allow updates for documents belonging to this user
      const existing = await collection.findOne({ id })
      if (!existing) return res.status(404).json({ error: 'Document not found.' })
      if (isIndustryCollection ? existing.companyId !== String(companyId) : existing.ownerId !== String(userId)) return res.status(403).json({ error: 'You do not have permission to modify this record.' })
      const result = await collection.findOneAndUpdate(
        isIndustryCollection ? { id, companyId: String(companyId) } : { id, ownerId: String(userId) },
        { $set: safeUpdates },
        { returnDocument: 'after' },
      )
      const updatedDocument = result?.value ?? result
      if (!updatedDocument) return res.status(404).json({ error: 'Document not found.' })
      return res.status(200).json(withoutMongoId(updatedDocument))
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query.id === 'string' ? req.query.id : ''
      if (!id) return res.status(400).json({ error: 'An id query parameter is required.' })
      const existing = await collection.findOne({ id })
      if (!existing) return res.status(404).json({ error: 'Document not found.' })
      if (isIndustryCollection ? existing.companyId !== String(companyId) : existing.ownerId !== String(userId)) return res.status(403).json({ error: 'You do not have permission to delete this record.' })
      const result = await collection.deleteOne(isIndustryCollection ? { id, companyId: String(companyId) } : { id, ownerId: String(userId) })
      if (!result.deletedCount) return res.status(404).json({ error: 'Document not found.' })
      return res.status(204).end()
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE, OPTIONS')
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    console.error('Database request failed:', error)
    return res.status(503).json({ error: 'Database service is unavailable.' })
  }
}
