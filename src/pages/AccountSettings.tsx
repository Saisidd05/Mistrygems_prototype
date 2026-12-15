import React, { useEffect, useState } from 'react'
import {
  User as UserIcon, Building2, Mail, Phone, MapPin, ShieldCheck,
  Pencil, Save, X, Camera, Trash2, CheckCircle2, AlertCircle, Calendar
} from 'lucide-react'
import { GlassCard } from '../components/ui/GlassCard'
import { GlowButton } from '../components/ui/GlowButton'
import { useToast } from '../components/ui/Toast'
import { getAccountType, useAuth, type AccountType, type User } from '../context/AuthContext'
import { cn, formatDate } from '../lib/utils'

const WORKSHOP_TYPES = [
  'Fabrication',
  'Assembly',
  'CNC Machining',
  'Tooling',
  'Finishing',
  'Jewellery & Gemstones',
  'Casting & Molding',
  'Sheet Metal',
  'Other',
]

const INDUSTRY_TYPES = [
  'Automotive & OEM',
  'Aerospace & Defense',
  'Precision Engineering',
  'Electronics & Electrical',
  'Jewellery & Gems',
  'Machinery & Equipment',
  'Medical Devices',
  'Consumer Goods',
  'Other',
]

interface SettingsFormState {
  name: string
  email: string
  mobile: string
  alternativeMobile: string
  profileImage: string
  workshopName: string
  workshopAddress: string
  city: string
  state: string
  pinCode: string
  workshopPhone: string
  workshopEmail: string
  workshopType: string
  specialization: string
  yearEstablished: string
  industryType: string
  gstin: string
}

const cleanMobile = (value: string) => {
  const digits = value.replace(/[\s\-()]/g, '')
  if (digits.startsWith('+91') && digits.length === 13) return digits.slice(3)
  if (digits.startsWith('91') && digits.length === 12) return digits.slice(2)
  return digits
}

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
const isValidIndianMobile = (value: string) => /^[6-9]\d{9}$/.test(cleanMobile(value))
const isValidPinCode = (value: string) => /^\d{6}$/.test(value.trim())
const isValidGst = (value: string) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(value.trim())

function mapUserToForm(user: User | null, mode: AccountType): SettingsFormState {
  const mobile = user?.mobile || user?.phone || ''
  return {
    name: user?.name || '',
    email: user?.email || '',
    mobile,
    alternativeMobile: user?.alternativeMobile || '',
    profileImage: user?.profileImage || '',
    workshopName: mode === 'industry' ? (user?.companyName || user?.workshopName || '') : (user?.workshopName || ''),
    workshopAddress: mode === 'industry' ? (user?.companyAddress || user?.workshopAddress || '') : (user?.workshopAddress || ''),
    city: user?.city || '',
    state: user?.state || '',
    pinCode: user?.pinCode || '',
    workshopPhone: mode === 'industry'
      ? (user?.officialPhone || user?.workshopPhone || user?.phone || mobile)
      : (user?.workshopPhone || user?.phone || mobile),
    workshopEmail: mode === 'industry'
      ? (user?.officialEmail || user?.workshopEmail || user?.email || '')
      : (user?.workshopEmail || user?.email || ''),
    workshopType: user?.workshopType || '',
    specialization: user?.specialization || '',
    yearEstablished: user?.yearEstablished != null ? String(user.yearEstablished) : '',
    industryType: user?.industryType || '',
    gstin: user?.gstin || '',
  }
}

function AccountSettingsView({ mode }: { mode: AccountType }) {
  const { user, refreshProfile, updateProfile } = useAuth()
  const { showToast } = useToast()

  const [editing, setEditing] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<SettingsFormState>(() => mapUserToForm(user, mode))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')

  const isIndustry = mode === 'industry'
  const actualType = getAccountType(user)

  // Always load latest profile directly from database for existing accounts
  useEffect(() => {
    let active = true
    const load = async () => {
      setLoadingProfile(true)
      const fresh = await refreshProfile()
      if (!active) return
      if (fresh) {
        setForm(mapUserToForm(fresh, mode))
      } else if (user) {
        setForm(mapUserToForm(user, mode))
      }
      setLoadingProfile(false)
    }
    void load()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  useEffect(() => {
    if (!editing && user) {
      setForm(mapUserToForm(user, mode))
    }
  }, [user, editing, mode])

  if (!user || actualType !== mode) {
    return (
      <GlassCard className="p-8 text-center text-sm text-glass-dim">
        You do not have permission to view this Account Settings page.
      </GlassCard>
    )
  }

  const updateField = (key: keyof SettingsFormState, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
    setSubmitError('')
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP).', 'error')
      return
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Profile photo must be under 1.5 MB.', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      updateField('profileImage', String(reader.result || ''))
    }
    reader.readAsDataURL(file)
  }

  const startEditing = () => {
    setForm(mapUserToForm(user, mode))
    setErrors({})
    setSubmitError('')
    setEditing(true)
  }

  const cancelEditing = () => {
    setForm(mapUserToForm(user, mode))
    setErrors({})
    setSubmitError('')
    setEditing(false)
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}

    if (!form.name.trim()) {
      next.name = isIndustry ? 'Contact Person Full Name is required.' : 'Owner Full Name is required.'
    }
    if (!form.email.trim()) {
      next.email = 'Email Address is required.'
    } else if (!isValidEmail(form.email)) {
      next.email = 'Enter a valid email address.'
    }

    if (!form.mobile.trim()) {
      next.mobile = 'Mobile Number is required.'
    } else if (!isValidIndianMobile(form.mobile)) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.'
    }

    if (form.alternativeMobile.trim() && !isValidIndianMobile(form.alternativeMobile)) {
      next.alternativeMobile = 'Enter a valid 10-digit Indian mobile number.'
    }

    if (!form.workshopName.trim()) {
      next.workshopName = isIndustry ? 'Company / Industry Name is required.' : 'Workshop Name is required.'
    }
    if (!form.workshopAddress.trim()) {
      next.workshopAddress = isIndustry ? 'Company Address is required.' : 'Workshop Address is required.'
    }
    if (!form.city.trim()) next.city = 'City is required.'
    if (!form.state.trim()) next.state = 'State is required.'

    if (!form.pinCode.trim()) {
      next.pinCode = 'PIN Code is required.'
    } else if (!isValidPinCode(form.pinCode)) {
      next.pinCode = 'PIN Code must be exactly 6 digits.'
    }

    if (!form.workshopPhone.trim()) {
      next.workshopPhone = isIndustry ? 'Official Contact Number is required.' : 'Workshop Contact Number is required.'
    } else if (!isValidIndianMobile(form.workshopPhone)) {
      next.workshopPhone = 'Enter a valid 10-digit Indian contact number.'
    }

    if (!form.workshopEmail.trim()) {
      next.workshopEmail = isIndustry ? 'Official Business Email is required.' : 'Workshop Email Address is required.'
    } else if (!isValidEmail(form.workshopEmail)) {
      next.workshopEmail = 'Enter a valid business email address.'
    }

    if (isIndustry) {
      if (!form.industryType.trim()) next.industryType = 'Industry Type is required.'
    } else {
      if (!form.workshopType.trim()) next.workshopType = 'Workshop Type is required.'
      if (!form.specialization.trim()) next.specialization = 'Manufacturing Services / Specialization is required.'
      if (form.yearEstablished.trim()) {
        const year = Number(form.yearEstablished.trim())
        if (!Number.isInteger(year) || year < 1800 || year > new Date().getFullYear()) {
          next.yearEstablished = `Enter a valid year between 1800 and ${new Date().getFullYear()}.`
        }
      }
    }

    if (form.gstin.trim() && !isValidGst(form.gstin)) {
      next.gstin = 'Enter a valid 15-character GST number (e.g. 33AABCU9603R1ZM).'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')

    if (!validate()) {
      showToast('Please fix the highlighted fields before saving.', 'error')
      return
    }

    setSaving(true)
    try {
      const payload = {
        mode: 'account-settings' as const,
        accountType: mode,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        mobile: cleanMobile(form.mobile),
        alternativeMobile: form.alternativeMobile.trim() ? cleanMobile(form.alternativeMobile) : '',
        profileImage: form.profileImage,
        workshopName: form.workshopName.trim(),
        workshopAddress: form.workshopAddress.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        workshopPhone: cleanMobile(form.workshopPhone),
        workshopEmail: form.workshopEmail.trim().toLowerCase(),
        gstin: form.gstin.trim().toUpperCase(),
        ...(isIndustry
          ? {
              companyName: form.workshopName.trim(),
              companyAddress: form.workshopAddress.trim(),
              officialPhone: cleanMobile(form.workshopPhone),
              officialEmail: form.workshopEmail.trim().toLowerCase(),
              industryType: form.industryType.trim(),
            }
          : {
              workshopType: form.workshopType.trim(),
              specialization: form.specialization.trim(),
              yearEstablished: form.yearEstablished.trim() ? Number(form.yearEstablished.trim()) : null,
            }),
      }

      const result = await updateProfile(payload)
      if (!result.success) {
        const msg = result.error || 'Unable to update account settings.'
        setSubmitError(msg)
        showToast(msg, 'error')
        return
      }

      const refreshed = await refreshProfile()
      setForm(mapUserToForm(refreshed || result.user || user, mode))
      setEditing(false)
      showToast('Account settings saved permanently.', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save account settings.'
      setSubmitError(msg)
      showToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  const typeOptions = isIndustry ? INDUSTRY_TYPES : WORKSHOP_TYPES
  const currentTypeValue = isIndustry ? form.industryType : form.workshopType
  const selectOptions = currentTypeValue && !typeOptions.includes(currentTypeValue)
    ? [currentTypeValue, ...typeOptions]
    : typeOptions

  const displayValues = mapUserToForm(user, mode)
  const initials = (displayValues.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">
            {isIndustry ? 'Industry Account Settings' : 'Workshop Account Settings'}
          </h1>
          <p className="page-subtitle">
            {isIndustry
              ? 'View and update your personal contact profile and registered company information.'
              : 'View and update your personal owner details and registered workshop information.'}
          </p>
        </div>
        {!editing && (
          <GlowButton
            type="button"
            size="sm"
            icon={<Pencil size={15} />}
            onClick={startEditing}
            disabled={loadingProfile}
          >
            Edit Details
          </GlowButton>
        )}
      </div>

      {/* Account Overview Banner */}
      <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#323232] text-[#DDD0C8] flex items-center justify-center text-lg font-bold overflow-hidden border border-[#323232]/20 flex-shrink-0">
            {(editing ? form.profileImage : displayValues.profileImage) ? (
              <img
                src={editing ? form.profileImage : displayValues.profileImage}
                alt={displayValues.name}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold font-sora text-[var(--mg-text)] truncate">{displayValues.name || '—'}</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#323232] text-[#DDD0C8]">
                <ShieldCheck size={12} /> {isIndustry ? 'Industry Account' : user.role || 'Workshop Owner'}
              </span>
            </div>
            <p className="text-xs text-glass-dim mt-0.5 truncate">{displayValues.workshopName || '—'}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-glass-dim">
              <span>Account ID: <span className="font-mono font-semibold text-[var(--mg-text)]">{user.id}</span></span>
              {user.username && <span>Username: <span className="font-mono text-[var(--mg-text)]">@{user.username}</span></span>}
              {user.createdAt && (
                <span className="inline-flex items-center gap-1">
                  <Calendar size={11} /> Registered: {formatDate(user.createdAt)}
                </span>
              )}
            </div>
          </div>
        </div>
        {user.updatedAt && (
          <div className="text-xs text-glass-dim sm:text-right">
            <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
              <CheckCircle2 size={13} /> Last updated {formatDate(user.updatedAt)}
            </span>
          </div>
        )}
      </GlassCard>

      {submitError && (
        <div className="rounded-xl bg-red-700/10 border border-red-700/30 px-4 py-3 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {loadingProfile ? (
        <GlassCard className="p-10 text-center text-sm text-glass-dim">
          Loading account information...
        </GlassCard>
      ) : editing ? (
        <form onSubmit={handleSave} noValidate className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* A. Personal Information (Edit Mode) */}
            <GlassCard className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#323232]/12 pb-3">
                <h3 className="text-base font-bold font-sora text-[var(--mg-text)] flex items-center gap-2">
                  <UserIcon size={18} /> Personal Information
                </h3>
                <span className="text-[11px] text-glass-dim"><span className="text-red-600">*</span> Required</span>
              </div>

              {/* Profile Photo Upload */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-xl bg-[#323232]/5 border border-[#323232]/12">
                <div className="w-14 h-14 rounded-xl bg-[#323232] text-[#DDD0C8] flex items-center justify-center font-bold overflow-hidden flex-shrink-0">
                  {form.profileImage ? (
                    <img src={form.profileImage} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--mg-text)]">
                    Profile Photo <span className="text-glass-dim font-normal">(Optional)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#323232] text-[#DDD0C8] hover:bg-[#1F1F1F] transition-all cursor-pointer">
                      <Camera size={13} /> Upload Photo
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                    {form.profileImage && (
                      <button
                        type="button"
                        onClick={() => updateField('profileImage', '')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-red-700/30 text-red-800 hover:bg-red-700/10"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <FormField
                label={isIndustry ? 'Contact Person Full Name' : 'Owner Full Name'}
                required
                error={errors.name}
              >
                <input
                  type="text"
                  className="glass-input"
                  value={form.name}
                  onChange={e => updateField('name', e.target.value)}
                  placeholder={isIndustry ? 'Enter contact person full name' : 'Enter owner full name'}
                />
              </FormField>

              <FormField label="Email Address" required error={errors.email}>
                <input
                  type="email"
                  className="glass-input"
                  value={form.email}
                  onChange={e => updateField('email', e.target.value)}
                  placeholder="name@example.com"
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Mobile Number" required error={errors.mobile}>
                  <input
                    type="tel"
                    className="glass-input"
                    value={form.mobile}
                    onChange={e => updateField('mobile', e.target.value)}
                    placeholder="10-digit Indian mobile"
                  />
                </FormField>

                <FormField label="Alternative Contact Number" optional error={errors.alternativeMobile}>
                  <input
                    type="tel"
                    className="glass-input"
                    value={form.alternativeMobile}
                    onChange={e => updateField('alternativeMobile', e.target.value)}
                    placeholder="10-digit mobile (optional)"
                  />
                </FormField>
              </div>
            </GlassCard>

            {/* B. Business Information (Edit Mode) */}
            <GlassCard className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#323232]/12 pb-3">
                <h3 className="text-base font-bold font-sora text-[var(--mg-text)] flex items-center gap-2">
                  <Building2 size={18} /> {isIndustry ? 'Company Information' : 'Workshop Information'}
                </h3>
                <span className="text-[11px] text-glass-dim"><span className="text-red-600">*</span> Required</span>
              </div>

              <FormField
                label={isIndustry ? 'Company / Industry Name' : 'Workshop Name'}
                required
                error={errors.workshopName}
              >
                <input
                  type="text"
                  className="glass-input"
                  value={form.workshopName}
                  onChange={e => updateField('workshopName', e.target.value)}
                  placeholder={isIndustry ? 'Enter registered company name' : 'Enter registered workshop name'}
                />
              </FormField>

              <FormField
                label={isIndustry ? 'Company Address' : 'Workshop Address'}
                required
                error={errors.workshopAddress}
              >
                <textarea
                  rows={2}
                  className="glass-input resize-none"
                  value={form.workshopAddress}
                  onChange={e => updateField('workshopAddress', e.target.value)}
                  placeholder="Street address, industrial estate / area"
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="City" required error={errors.city}>
                  <input
                    type="text"
                    className="glass-input"
                    value={form.city}
                    onChange={e => updateField('city', e.target.value)}
                    placeholder="City"
                  />
                </FormField>

                <FormField label="State" required error={errors.state}>
                  <input
                    type="text"
                    className="glass-input"
                    value={form.state}
                    onChange={e => updateField('state', e.target.value)}
                    placeholder="State"
                  />
                </FormField>

                <FormField label="PIN Code" required error={errors.pinCode}>
                  <input
                    type="text"
                    maxLength={6}
                    className="glass-input"
                    value={form.pinCode}
                    onChange={e => updateField('pinCode', e.target.value.replace(/\D/g, ''))}
                    placeholder="6 digits"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label={isIndustry ? 'Official Contact Number' : 'Workshop Contact Number'}
                  required
                  error={errors.workshopPhone}
                >
                  <input
                    type="tel"
                    className="glass-input"
                    value={form.workshopPhone}
                    onChange={e => updateField('workshopPhone', e.target.value)}
                    placeholder="10-digit Indian mobile"
                  />
                </FormField>

                <FormField
                  label={isIndustry ? 'Official Business Email' : 'Workshop Email Address'}
                  required
                  error={errors.workshopEmail}
                >
                  <input
                    type="email"
                    className="glass-input"
                    value={form.workshopEmail}
                    onChange={e => updateField('workshopEmail', e.target.value)}
                    placeholder="contact@company.com"
                  />
                </FormField>
              </div>

              {isIndustry ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Industry Type" required error={errors.industryType}>
                    <select
                      className="glass-input"
                      value={form.industryType}
                      onChange={e => updateField('industryType', e.target.value)}
                    >
                      <option value="">Select Industry Type</option>
                      {selectOptions.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="GST Number" optional error={errors.gstin}>
                    <input
                      type="text"
                      maxLength={15}
                      className="glass-input uppercase font-mono"
                      value={form.gstin}
                      onChange={e => updateField('gstin', e.target.value.toUpperCase())}
                      placeholder="15-character GSTIN (if registered)"
                    />
                  </FormField>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Workshop Type" required error={errors.workshopType}>
                      <select
                        className="glass-input"
                        value={form.workshopType}
                        onChange={e => updateField('workshopType', e.target.value)}
                      >
                        <option value="">Select Workshop Type</option>
                        {selectOptions.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </FormField>

                    <FormField label="Year of Establishment" optional error={errors.yearEstablished}>
                      <input
                        type="number"
                        min={1800}
                        max={new Date().getFullYear()}
                        className="glass-input"
                        value={form.yearEstablished}
                        onChange={e => updateField('yearEstablished', e.target.value)}
                        placeholder="e.g. 2015"
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      label="Manufacturing Services / Specialization"
                      required
                      error={errors.specialization}
                    >
                      <input
                        type="text"
                        className="glass-input"
                        value={form.specialization}
                        onChange={e => updateField('specialization', e.target.value)}
                        placeholder="e.g. Precision CNC, Turning, Polishing"
                      />
                    </FormField>

                    <FormField label="GST Number" optional error={errors.gstin}>
                      <input
                        type="text"
                        maxLength={15}
                        className="glass-input uppercase font-mono"
                        value={form.gstin}
                        onChange={e => updateField('gstin', e.target.value.toUpperCase())}
                        placeholder="15-character GSTIN (if registered)"
                      />
                    </FormField>
                  </div>
                </>
              )}
            </GlassCard>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <GlowButton
              type="button"
              variant="outline"
              size="sm"
              icon={<X size={15} />}
              onClick={cancelEditing}
              disabled={saving}
            >
              Cancel
            </GlowButton>
            <GlowButton
              type="submit"
              size="sm"
              loading={saving}
              icon={<Save size={15} />}
            >
              Save Changes
            </GlowButton>
          </div>
        </form>
      ) : (
        /* View Mode */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* A. Personal Information (View Mode) */}
          <GlassCard className="p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#323232]/12 pb-3">
              <h3 className="text-base font-bold font-sora text-[var(--mg-text)] flex items-center gap-2">
                <UserIcon size={18} /> Personal Information
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailItem
                icon={<UserIcon size={14} />}
                label={isIndustry ? 'Contact Person Full Name' : 'Owner Full Name'}
                value={displayValues.name}
              />
              <DetailItem
                icon={<Mail size={14} />}
                label="Email Address"
                value={displayValues.email}
              />
              <DetailItem
                icon={<Phone size={14} />}
                label="Mobile Number"
                value={displayValues.mobile}
              />
              <DetailItem
                icon={<Phone size={14} />}
                label="Alternative Contact Number"
                value={displayValues.alternativeMobile}
                optional
              />
            </div>
          </GlassCard>

          {/* B. Business Information (View Mode) */}
          <GlassCard className="p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#323232]/12 pb-3">
              <h3 className="text-base font-bold font-sora text-[var(--mg-text)] flex items-center gap-2">
                <Building2 size={18} /> {isIndustry ? 'Company Information' : 'Workshop Information'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailItem
                icon={<Building2 size={14} />}
                label={isIndustry ? 'Company / Industry Name' : 'Workshop Name'}
                value={displayValues.workshopName}
              />
              <DetailItem
                icon={<Building2 size={14} />}
                label={isIndustry ? 'Industry Type' : 'Workshop Type'}
                value={isIndustry ? displayValues.industryType : displayValues.workshopType}
              />
              <div className="sm:col-span-2">
                <DetailItem
                  icon={<MapPin size={14} />}
                  label={isIndustry ? 'Company Address' : 'Workshop Address'}
                  value={displayValues.workshopAddress}
                />
              </div>
              <DetailItem label="City" value={displayValues.city} />
              <DetailItem label="State" value={displayValues.state} />
              <DetailItem label="PIN Code" value={displayValues.pinCode} mono />
              <DetailItem
                icon={<Phone size={14} />}
                label={isIndustry ? 'Official Contact Number' : 'Workshop Contact Number'}
                value={displayValues.workshopPhone}
              />
              <DetailItem
                icon={<Mail size={14} />}
                label={isIndustry ? 'Official Business Email' : 'Workshop Email Address'}
                value={displayValues.workshopEmail}
              />
              {!isIndustry && (
                <>
                  <DetailItem
                    label="Manufacturing Services / Specialization"
                    value={displayValues.specialization}
                  />
                  <DetailItem
                    label="Year of Establishment"
                    value={displayValues.yearEstablished}
                    optional
                  />
                </>
              )}
              <DetailItem
                label="GST Number"
                value={displayValues.gstin}
                mono
                optional
              />
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  )
}

function FormField({
  label,
  required,
  optional,
  error,
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-[var(--mg-text)] mb-1.5">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
        {optional && <span className="text-glass-dim font-normal ml-1">(Optional)</span>}
      </span>
      {children}
      {error && <span className="block text-[11px] text-red-700 font-medium mt-1">{error}</span>}
    </label>
  )
}

function DetailItem({
  icon,
  label,
  value,
  mono,
  optional,
}: {
  icon?: React.ReactNode
  label: string
  value?: string
  mono?: boolean
  optional?: boolean
}) {
  const display = value?.trim() ? value : 'Not provided'
  const isEmpty = !value?.trim()
  return (
    <div className="p-3 rounded-xl bg-[#323232]/5 border border-[#323232]/10">
      <p className="text-[11px] text-glass-dim flex items-center gap-1.5">
        {icon}
        <span>{label}</span>
        {optional && <span className="opacity-75">(Optional)</span>}
      </p>
      <p
        className={cn(
          'text-xs font-semibold mt-1 break-words',
          isEmpty ? 'text-glass-dim italic font-normal' : 'text-[var(--mg-text)]',
          mono && !isEmpty && 'font-mono'
        )}
      >
        {display}
      </p>
    </div>
  )
}

export function WorkshopAccountSettings() {
  return <AccountSettingsView mode="workshop" />
}

export function IndustryAccountSettings() {
  return <AccountSettingsView mode="industry" />
}
