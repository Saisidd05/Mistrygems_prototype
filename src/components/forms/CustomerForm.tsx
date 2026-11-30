import React, { useState } from 'react'
import { GlowButton } from '../ui/GlowButton'
import type { Customer } from '../../lib/data'

interface CustomerFormProps {
  initial?: Partial<Customer>
  onSubmit: (data: Omit<Customer, 'id'>) => Promise<void> | void
  onCancel: () => void
  loading?: boolean
}

type CustomerFormData = Omit<Customer, 'id' | 'address' | 'state' | 'pinCode'> & { address: string; state: string; pinCode: string }
type Field = 'name' | 'email' | 'phone' | 'address' | 'city' | 'state' | 'pinCode'
type Errors = Partial<Record<Field, string>>

const inputClass = (invalid: boolean) => `glass-input ${invalid ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/30' : ''}`

export function CustomerForm({ initial, onSubmit, onCancel, loading = false }: CustomerFormProps) {
  const [form, setForm] = useState<CustomerFormData>({
    name: initial?.name || '', company: initial?.company || '', email: initial?.email || '', phone: initial?.phone || '',
    address: initial?.address || '', city: initial?.city || '', state: initial?.state || '', pinCode: initial?.pinCode || '',
    totalJobs: initial?.totalJobs || 0, totalRevenue: initial?.totalRevenue || 0, status: initial?.status || 'Active', avatar: initial?.avatar || '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof CustomerFormData>(key: K, value: CustomerFormData[K]) => {
    setForm(current => ({ ...current, [key]: value }))
    if (key in errors) setErrors(current => ({ ...current, [key]: undefined }))
  }
  const validate = (): Errors => {
    const next: Errors = {}
    const name = form.name.trim(); const email = form.email.trim(); const phone = form.phone.replace(/\D/g, '')
    if (name.length < 2) next.name = 'Enter the customer’s full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email address.'
    if (!/^[6-9]\d{9}$/.test(phone)) next.phone = 'Enter a valid 10-digit Indian mobile number.'
    if (form.address.trim().length < 3) next.address = 'Enter the customer address.'
    if (form.city.trim().length < 2) next.city = 'Enter the city.'
    if (form.state.trim().length < 2) next.state = 'Enter the state.'
    if (!/^\d{6}$/.test(form.pinCode.trim())) next.pinCode = 'PIN code must contain exactly 6 digits.'
    return next
  }
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (saving || loading) return
    const nextErrors = validate()
    setErrors(nextErrors)
    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      document.getElementById(`customer-${firstInvalid}`)?.focus()
      return
    }
    const name = form.name.trim()
    const initials = name.split(/\s+/).map(word => word[0]).join('').toUpperCase().slice(0, 2)
    setSaving(true)
    try {
      await onSubmit({ ...form, name, company: form.company.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.replace(/\D/g, ''), address: form.address.trim(), city: form.city.trim(), state: form.state.trim(), pinCode: form.pinCode.trim(), avatar: initials })
    } catch (error) {
      setErrors({ email: error instanceof Error ? error.message : 'Unable to save the customer. Please try again.' })
    } finally { setSaving(false) }
  }
  const requiredLabel = (label: string) => <>{label} <span className="text-red-400" aria-hidden="true">*</span><span className="sr-only">required</span></>
  const error = (field: Field) => errors[field] && <p className="mt-1 text-[11px] text-red-400" role="alert">{errors[field]}</p>

  return <form onSubmit={handleSubmit} noValidate className="space-y-4">
    <p className="text-[11px] text-glass-dim"><span className="text-red-400">*</span> Required fields</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-name">{requiredLabel('Full Name')}</label><input id="customer-name" className={inputClass(!!errors.name)} value={form.name} onChange={event => set('name', event.target.value)} autoComplete="name" aria-invalid={!!errors.name} />{error('name')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-phone">{requiredLabel('Mobile Number')}</label><input id="customer-phone" className={inputClass(!!errors.phone)} value={form.phone} onChange={event => set('phone', event.target.value)} inputMode="numeric" maxLength={10} placeholder="9876543210" autoComplete="tel" aria-invalid={!!errors.phone} />{error('phone')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-email">{requiredLabel('Email Address')}</label><input id="customer-email" type="email" className={inputClass(!!errors.email)} value={form.email} onChange={event => set('email', event.target.value)} autoComplete="email" aria-invalid={!!errors.email} />{error('email')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-company">Company / Business Name <span className="text-glass-dim">(Optional)</span></label><input id="customer-company" className="glass-input" value={form.company} onChange={event => set('company', event.target.value)} /></div>
      <div className="sm:col-span-2"><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-address">{requiredLabel('Customer Address')}</label><textarea id="customer-address" className={inputClass(!!errors.address)} rows={2} value={form.address} onChange={event => set('address', event.target.value)} autoComplete="street-address" aria-invalid={!!errors.address} />{error('address')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-city">{requiredLabel('City')}</label><input id="customer-city" className={inputClass(!!errors.city)} value={form.city} onChange={event => set('city', event.target.value)} autoComplete="address-level2" aria-invalid={!!errors.city} />{error('city')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-state">{requiredLabel('State')}</label><input id="customer-state" className={inputClass(!!errors.state)} value={form.state} onChange={event => set('state', event.target.value)} autoComplete="address-level1" aria-invalid={!!errors.state} />{error('state')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-pinCode">{requiredLabel('PIN Code')}</label><input id="customer-pinCode" className={inputClass(!!errors.pinCode)} value={form.pinCode} onChange={event => set('pinCode', event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} autoComplete="postal-code" aria-invalid={!!errors.pinCode} />{error('pinCode')}</div>
      <div><label className="mb-1.5 block text-xs font-medium text-glass-dim" htmlFor="customer-status">Status <span className="text-glass-dim">(Optional)</span></label><select id="customer-status" className="glass-select" value={form.status} onChange={event => set('status', event.target.value as CustomerFormData['status'])}><option>Active</option><option>Inactive</option></select></div>
    </div>
    <div className="flex gap-3 pt-2"><GlowButton type="button" variant="outline" className="flex-1" onClick={onCancel} disabled={saving || loading}>Cancel</GlowButton><GlowButton type="submit" className="flex-1" loading={saving || loading}>{initial?.id ? 'Update Customer' : 'Add Customer'}</GlowButton></div>
  </form>
}
