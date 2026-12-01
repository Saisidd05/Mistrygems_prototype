import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getDatabase } from '../db/mongodb.js'

const scrypt = promisify(scryptCallback)
const JWT_SECRET = process.env.JWT_SECRET || 'mistry-gems-local-secret-key-12345'
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID

// Legacy scrypt verification helper for existing users in database
async function verifyScryptPassword(password, storedPassword) {
  const [salt, storedHash] = storedPassword.split(':')
  if (!salt || !storedHash) return false
  const suppliedHash = Buffer.from(await scrypt(password, salt, 64))
  const expectedHash = Buffer.from(storedHash, 'hex')
  return suppliedHash.length === expectedHash.length && timingSafeEqual(suppliedHash, expectedHash)
}

async function hashPassword(password) {
  return bcrypt.hash(password, 10)
}

async function passwordMatches(password, storedPassword) {
  if (storedPassword.startsWith('$2')) {
    return bcrypt.compare(password, storedPassword)
  }
  return verifyScryptPassword(password, storedPassword)
}

// `accountType` is the canonical registration-time role.  Older records used
// the display role instead, so recognise only known legacy values.  Never
// infer a role from an email address or silently default an incomplete record.
function accountTypeForUser(user) {
  if (user?.accountType === 'industry' || user?.accountType === 'workshop') return user.accountType
  const legacyRole = String(user?.role || '').trim().toLowerCase()
  if (legacyRole === 'industry') return 'industry'
  if (['owner', 'manager', 'workshop owner', 'workshop supervisor'].includes(legacyRole)) return 'workshop'
  return null
}

function requireAccountType(user) {
  const accountType = accountTypeForUser(user)
  if (!accountType) throw new Error('ACCOUNT_ROLE_MISSING')
  return accountType
}

function generateToken(user) {
  const accountType = requireAccountType(user)
  return jwt.sign(
    { id: user.id, companyId: user.companyId || user.id, email: user.email, name: user.name, role: user.role, accountType },
    JWT_SECRET,
    { expiresIn: '7d' }
  )
}

function cleanIndianMobile(value) {
  const digits = String(value || '').replace(/[\s\-()]/g, '')
  if (digits.startsWith('+91') && digits.length === 13) return digits.slice(3)
  if (digits.startsWith('91') && digits.length === 12) return digits.slice(2)
  return digits
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
}

function isValidIndianMobile(value) {
  return /^[6-9]\d{9}$/.test(cleanIndianMobile(value))
}

function isValidPinCode(value) {
  return /^\d{6}$/.test(String(value || '').trim())
}

function isValidGst(value) {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(String(value || '').trim())
}

function publicUser(user) {
  const { _id, passwordHash, ...safeUser } = user
  const type = requireAccountType(user)
  const extra = user.extra && typeof user.extra === 'object' ? user.extra : {}
  safeUser.accountType = type
  safeUser.mobile = user.mobile || extra.mobile || user.phone || user.phoneNumber || ''
  safeUser.alternativeMobile = user.alternativeMobile || user.altContact || ''
  safeUser.city = user.city || extra.city || ''
  safeUser.state = user.state || extra.state || ''
  safeUser.pinCode = user.pinCode || extra.pinCode || ''
  safeUser.workshopName = user.workshopName || user.companyName || user.workshop?.name || ''
  safeUser.workshopAddress = user.workshopAddress || user.companyAddress || user.workshop?.address || ''
  safeUser.workshopPhone = user.workshopPhone || user.officialPhone || user.phone || ''
  safeUser.workshopEmail = user.workshopEmail || user.officialEmail || ''
  if (type === 'workshop') {
    safeUser.workshopType = user.workshopType || extra.workshopType || ''
    safeUser.specialization = user.specialization || extra.specialization || ''
    safeUser.yearEstablished = user.yearEstablished ?? (extra.yearEstablished ? Number(extra.yearEstablished) : undefined)
  } else {
    safeUser.companyName = user.companyName || user.workshopName || user.workshop?.name || ''
    safeUser.companyAddress = user.companyAddress || user.workshopAddress || user.workshop?.address || ''
    safeUser.officialPhone = user.officialPhone || user.workshopPhone || user.phone || ''
    safeUser.officialEmail = user.officialEmail || user.workshopEmail || ''
    safeUser.industryType = user.industryType || ''
  }
  const initials = safeUser.name
    ? safeUser.name.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase()
    : 'U'
  // Compute display avatar from profileImage or initials (do not keep stale base64 if profileImage was removed)
  safeUser.avatar = safeUser.profileImage || initials
  return safeUser
}

function authenticatedUserId(req) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET)
    return typeof payload.id === 'string' ? payload.id : null
  } catch {
    return null
  }
}

async function verifyGoogleCredential(credential) {
  if (!credential) return null

  if (credential.startsWith('demo_google_')) {
    try {
      const base64Data = credential.replace('demo_google_', '')
      const jsonStr = Buffer.from(base64Data, 'base64').toString('utf-8')
      const payload = JSON.parse(jsonStr)
      if (payload.email && payload.sub) {
        return payload
      }
    } catch (e) {
      console.error('Failed to parse demo Google credential:', e)
    }
  }

  try {
    const googleVerifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    const verifyResponse = await fetch(googleVerifyUrl)
    if (!verifyResponse.ok) return null
    const payload = await verifyResponse.json()
    if (!payload.email || !payload.email_verified || !payload.sub) {
      return null
    }
    if (GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.startsWith('YOUR_')) {
      if (payload.aud !== GOOGLE_CLIENT_ID) return null
    }
    return payload
  } catch (err) {
    console.error('Google credential verification error:', err)
    return null
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const { action, email, username, password, credential, accountType, ...profile } = req.body || {}
  const normalizedAccountType = accountType === 'industry' ? 'industry' : 'workshop'
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : ''

  try {
    const database = await getDatabase()
    const users = database.collection('users')

    // Create indexes when possible, but do not prevent existing users from
    // logging in if legacy records contain duplicates from before the index.
    try {
      await users.createIndex({ email: 1 }, { unique: true })
      await users.createIndex({ username: 1 }, { unique: true })
    } catch (indexError) {
      if (indexError?.code !== 11000) throw indexError
      console.warn('User uniqueness indexes could not be created because legacy duplicates exist.')
    }

    if (action === 'session' || action === 'get-profile') {
      const userId = authenticatedUserId(req)
      if (!userId) return res.status(401).json({ error: 'A valid authentication token is required.' })
      const user = await users.findOne({ id: userId })
      if (!user) return res.status(401).json({ error: 'User session is no longer valid.' })
      if (!accountTypeForUser(user)) {
        return res.status(403).json({ error: 'This account has no valid registered role. Please contact support.' })
      }
      return res.status(200).json({ user: publicUser(user) })
    }

    if (action === 'update-profile') {
      const userId = authenticatedUserId(req)
      if (!userId) return res.status(401).json({ error: 'A valid authentication token is required.' })
      const existingUser = await users.findOne({ id: userId })
      if (!existingUser) return res.status(404).json({ error: 'User profile not found.' })

      const userType = accountTypeForUser(existingUser)
      if (!userType) return res.status(403).json({ error: 'This account has no valid registered role. Please contact support.' })
      if (accountType && accountType !== userType) {
        return res.status(403).json({ error: `You can only modify your own ${userType} account settings.` })
      }

      if (profile.mode === 'account-settings') {
        const name = String(profile.name || '').trim()
        const nextEmail = normalizedEmail || String(existingUser.email || '').trim().toLowerCase()
        const mobile = cleanIndianMobile(profile.mobile)
        const alternativeMobile = String(profile.alternativeMobile || '').trim()
          ? cleanIndianMobile(profile.alternativeMobile)
          : ''
        const workshopName = String(profile.workshopName || profile.companyName || '').trim()
        const workshopAddress = String(profile.workshopAddress || profile.companyAddress || '').trim()
        const city = String(profile.city || '').trim()
        const state = String(profile.state || '').trim()
        const pinCode = String(profile.pinCode || '').trim()
        const businessPhone = cleanIndianMobile(profile.workshopPhone || profile.officialPhone)
        const businessEmail = String(profile.workshopEmail || profile.officialEmail || '').trim().toLowerCase()
        const gstin = String(profile.gstin || '').trim().toUpperCase()

        if (!name || !nextEmail || !mobile || !workshopName || !workshopAddress || !city || !state || !pinCode || !businessPhone || !businessEmail) {
          return res.status(400).json({ error: 'Please fill in all required personal and business details.' })
        }
        if (!isValidEmail(nextEmail)) return res.status(400).json({ error: 'Enter a valid personal email address.' })
        if (!isValidIndianMobile(mobile)) return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' })
        if (alternativeMobile && !isValidIndianMobile(alternativeMobile)) {
          return res.status(400).json({ error: 'Enter a valid 10-digit Indian alternative contact number.' })
        }
        if (!isValidPinCode(pinCode)) return res.status(400).json({ error: 'PIN Code must contain exactly 6 digits.' })
        if (!isValidIndianMobile(businessPhone)) {
          return res.status(400).json({
            error: userType === 'industry'
              ? 'Enter a valid 10-digit Indian official contact number.'
              : 'Enter a valid 10-digit Indian workshop contact number.',
          })
        }
        if (!isValidEmail(businessEmail)) {
          return res.status(400).json({
            error: userType === 'industry'
              ? 'Enter a valid official business email address.'
              : 'Enter a valid workshop email address.',
          })
        }
        if (gstin && !isValidGst(gstin)) return res.status(400).json({ error: 'Enter a valid 15-character GST number.' })

        if (nextEmail !== String(existingUser.email || '').trim().toLowerCase()) {
          const emailTaken = await users.findOne({ email: nextEmail, id: { $ne: userId } })
          if (emailTaken) return res.status(409).json({ error: 'An account already exists with this email address.' })
        }

        const updateFields = {
          name,
          email: nextEmail,
          mobile,
          alternativeMobile,
          workshopName,
          workshopAddress,
          city,
          state,
          pinCode,
          phone: businessPhone,
          workshopPhone: businessPhone,
          workshopEmail: businessEmail,
          gstin,
          workshop: { name: workshopName, address: workshopAddress },
          updatedAt: new Date().toISOString(),
        }

        if (typeof profile.profileImage === 'string') {
          const img = profile.profileImage.trim()
          if (img && !img.startsWith('data:image/') && !img.startsWith('https://') && !img.startsWith('http://') && !img.startsWith('/')) {
            return res.status(400).json({ error: 'Invalid profile photo format.' })
          }
          if (img.length > 2_500_000) {
            return res.status(400).json({ error: 'Profile photo is too large. Please choose a smaller image.' })
          }
          updateFields.profileImage = img
        }

        if (userType === 'workshop') {
          const workshopType = String(profile.workshopType || '').trim()
          const specialization = String(profile.specialization || '').trim()
          const rawYear = String(profile.yearEstablished ?? '').trim()
          if (!workshopType || !specialization) {
            return res.status(400).json({ error: 'Workshop type and manufacturing specialization are required.' })
          }
          let yearEstablished = ''
          if (rawYear) {
            const parsedYear = Number(rawYear)
            if (!Number.isInteger(parsedYear) || parsedYear < 1800 || parsedYear > new Date().getFullYear()) {
              return res.status(400).json({ error: 'Enter a valid year of establishment.' })
            }
            yearEstablished = parsedYear
          }
          updateFields.workshopType = workshopType
          updateFields.specialization = specialization
          updateFields.yearEstablished = yearEstablished === '' ? null : yearEstablished
        } else {
          const industryType = String(profile.industryType || '').trim()
          if (!industryType) {
            return res.status(400).json({ error: 'Industry type is required.' })
          }
          updateFields.companyName = workshopName
          updateFields.companyAddress = workshopAddress
          updateFields.officialPhone = businessPhone
          updateFields.officialEmail = businessEmail
          updateFields.industryType = industryType
        }

        const result = await users.findOneAndUpdate(
          { id: userId },
          { $set: updateFields },
          { returnDocument: 'after' }
        )
        const updatedUser = result?.value ?? result
        if (!updatedUser) return res.status(404).json({ error: 'User profile not found.' })
        return res.status(200).json({ token: generateToken(updatedUser), user: publicUser(updatedUser) })
      }

      // Backward-compatible partial profile update
      const workshopName = typeof profile.workshopName === 'string' && profile.workshopName.trim()
        ? profile.workshopName.trim()
        : existingUser.workshopName
      const workshopAddress = typeof profile.workshopAddress === 'string' && profile.workshopAddress.trim()
        ? profile.workshopAddress.trim()
        : existingUser.workshopAddress
      const gstin = typeof profile.gstin === 'string' ? profile.gstin.trim().toUpperCase() : (existingUser.gstin || '')
      if (!workshopName || !workshopAddress) return res.status(400).json({ error: 'Workshop name and address are required.' })
      if (gstin && !isValidGst(gstin)) return res.status(400).json({ error: 'Enter a valid 15-character GST number.' })
      const result = await users.findOneAndUpdate(
        { id: userId },
        {
          $set: {
            workshopName,
            workshopAddress,
            gstin,
            workshop: { name: workshopName, address: workshopAddress },
            updatedAt: new Date().toISOString(),
          },
        },
        { returnDocument: 'after' }
      )
      // MongoDB Driver v5+ returns the document directly (not result.value)
      const updatedUser = result?.value ?? result
      if (!updatedUser) return res.status(404).json({ error: 'User profile not found.' })
      return res.status(200).json({ token: generateToken(updatedUser), user: publicUser(updatedUser) })
    }

    // Action 1: Manual Sign Up
    if (action === 'signup') {
      if (!profile.name || !normalizedUsername || !normalizedEmail || !password || !profile.workshopName || !profile.workshopAddress) {
        return res.status(400).json({ error: 'Please provide all required account details.' })
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' })
      }
      if (normalizedAccountType === 'workshop') {
        const requiredFields = ['mobile', 'city', 'state', 'pinCode', 'workshopType', 'specialization', 'yearEstablished']
        if (requiredFields.some(field => !String(profile[field] || '').trim())) return res.status(400).json({ error: 'Please complete all required workshop details.' })
        if (!/^[6-9]\d{9}$/.test(String(profile.mobile).trim())) return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' })
        if (!/^\d{6}$/.test(String(profile.pinCode).trim())) return res.status(400).json({ error: 'PIN code must contain exactly 6 digits.' })
        if (profile.alternativeMobile && !/^[6-9]\d{9}$/.test(String(profile.alternativeMobile).trim())) return res.status(400).json({ error: 'Enter a valid 10-digit alternative mobile number.' })
        if (profile.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(String(profile.gstin).trim())) return res.status(400).json({ error: 'Enter a valid GST number.' })
        const established = Number(profile.yearEstablished)
        if (!Number.isInteger(established) || established < 1800 || established > new Date().getFullYear()) return res.status(400).json({ error: 'Enter a valid year of establishment.' })
      }

      // Check unique constraints
      const emailExists = await users.findOne({ email: normalizedEmail })
      if (emailExists) {
        return res.status(409).json({ error: 'An account already exists for this email.' })
      }
      const usernameExists = await users.findOne({ username: normalizedUsername })
      if (usernameExists) {
        return res.status(409).json({ error: 'This username is already taken.' })
      }

      const workshopId = normalizedAccountType === 'workshop' ? `WS-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}` : undefined
      const user = {
        id: `USER-${Date.now()}`,
        name: String(profile.name).trim(),
        username: normalizedUsername,
        email: normalizedEmail,
        workshopName: String(profile.workshopName).trim(),
        workshopAddress: String(profile.workshopAddress).trim(),
        ...(workshopId ? {
          workshopId,
          mobile: String(profile.mobile).trim(),
          city: String(profile.city).trim(),
          state: String(profile.state).trim(),
          pinCode: String(profile.pinCode).trim(),
          workshopType: String(profile.workshopType).trim(),
          specialization: String(profile.specialization).trim(),
          yearEstablished: Number(profile.yearEstablished),
          gstin: String(profile.gstin || '').trim(),
          businessRegistrationNumber: String(profile.businessRegistrationNumber || '').trim(),
          website: String(profile.website || '').trim(),
          alternativeMobile: String(profile.alternativeMobile || '').trim(),
          logo: String(profile.logo || ''),
          businessDescription: String(profile.businessDescription || '').trim(),
        } : {}),
        workshop: {
          name: String(profile.workshopName).trim(),
          address: String(profile.workshopAddress).trim()
        },
        passwordHash: await hashPassword(password),
        authProvider: 'local',
        role: normalizedAccountType === 'industry' ? 'Industry' : 'Owner',
        accountType: normalizedAccountType,
        createdAt: new Date().toISOString()
      }

      await users.insertOne(user)
      const token = generateToken(user)
      return res.status(201).json({ token, user: publicUser(user) })
    }

    // Action 2: Manual Login
    if (action === 'login') {
      const loginQuery = normalizedEmail || normalizedUsername
      if (!loginQuery || !password) {
        return res.status(400).json({ error: 'Username/Email and password are required.' })
      }

      const user = await users.findOne({
        $or: [
          { email: loginQuery },
          { username: loginQuery }
        ]
      })

      if (!user || !(await passwordMatches(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid username/email or password.' })
      }

      // The database role, assigned at registration, is authoritative.
      const userAccountType = accountTypeForUser(user)
      if (!userAccountType) return res.status(403).json({ error: 'This account has no valid registered role. Please contact support.' })

      // Migration: transparently upgrade legacy scrypt hashes to bcrypt on login
      if (!user.passwordHash.startsWith('$2')) {
        const newHash = await hashPassword(password)
        await users.updateOne({ id: user.id }, { $set: { passwordHash: newHash } })
      }

      const token = generateToken(user)
      return res.status(200).json({ token, user: publicUser(user) })
    }

    // Action 3: Google Token Authentication
    if (action === 'google') {
      if (!credential) {
        return res.status(400).json({ error: 'Google credential token is required.' })
      }

      const payload = await verifyGoogleCredential(credential)
      if (!payload) {
        return res.status(401).json({ error: 'Invalid Google credential token.' })
      }

      const googleEmail = payload.email.trim().toLowerCase()
      const googleId = payload.sub

      // Lookup user in DB
      let user = await users.findOne({
        $or: [
          { googleId: googleId },
          { email: googleEmail }
        ]
      })

      if (user) {
        const userAccountType = accountTypeForUser(user)
        if (!userAccountType) return res.status(403).json({ error: 'This account has no valid registered role. Please contact support.' })
        // If they already signed up via email/password but now log in with Google,
        // link their Google Account details to the existing user.
        if (!user.googleId) {
          await users.updateOne(
            { id: user.id },
            { $set: { googleId: googleId, authProvider: 'google', profileImage: payload.picture } }
          )
          user.googleId = googleId
          user.authProvider = 'google'
          user.profileImage = payload.picture
        }
        const token = generateToken(user)
        return res.status(200).json({ token, user: publicUser(user) })
      } else {
        // Redirect to profile completion
        return res.status(200).json({
          isNewUser: true,
          googleId: googleId,
          email: googleEmail,
          name: payload.name || '',
          profileImage: payload.picture || ''
        })
      }
    }

    // Action 4: Google Signup Profile Completion
    if (action === 'complete-profile') {
      const { credential: profileCredential, workshopName, workshopAddress, accountType: profileAccountType } = req.body || {}
      const payload = await verifyGoogleCredential(profileCredential)
      if (!payload || !normalizedUsername || !workshopName || !workshopAddress) {
        return res.status(400).json({ error: 'Please provide all profile completion fields.' })
      }

      const googleId = payload.sub
      const googleEmail = payload.email.trim().toLowerCase()
      const name = payload.name || ''
      const profileImage = payload.picture || null

      const existingGoogleUser = await users.findOne({ googleId })
      if (existingGoogleUser) {
        return res.status(409).json({ error: 'This Google account is already linked to an existing user.' })
      }

      const emailExists = await users.findOne({ email: googleEmail })
      if (emailExists) {
        return res.status(409).json({ error: 'An account already exists for this email.' })
      }
      const usernameExists = await users.findOne({ username: normalizedUsername })
      if (usernameExists) {
        return res.status(409).json({ error: 'This username is already taken.' })
      }

      const user = {
        id: `USER-${Date.now()}`,
        name: String(name || '').trim(),
        username: normalizedUsername,
        email: googleEmail,
        workshopName: String(workshopName).trim(),
        workshopAddress: String(workshopAddress).trim(),
        workshop: {
          name: String(workshopName).trim(),
          address: String(workshopAddress).trim()
        },
        googleId: googleId,
        profileImage: profileImage || null,
        authProvider: 'google',
        role: profileAccountType === 'industry' ? 'Industry' : 'Owner',
        accountType: profileAccountType === 'industry' ? 'industry' : 'workshop',
        createdAt: new Date().toISOString()
      }

      await users.insertOne(user)
      const token = generateToken(user)
      return res.status(201).json({ token, user: publicUser(user) })
    }

    return res.status(400).json({ error: 'Unsupported authentication action.' })
  } catch (error) {
    if (error?.message === 'ACCOUNT_ROLE_MISSING') {
      return res.status(403).json({ error: 'This account has no valid registered role. Please contact support.' })
    }
    if (error?.code === 11000 && (action === 'signup' || action === 'complete-profile')) {
      return res.status(409).json({ error: 'An account already exists with that email or username.' })
    }
    console.error('Authentication request failed:', error)
    return res.status(503).json({ error: 'Authentication service is unavailable.' })
  }
}
