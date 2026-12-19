import React, { useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail, Lock, User, Building, MapPin, ArrowRight,
  Phone, Hash, Building2, Wrench, Calendar, Eye, EyeOff, Settings, Home
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Signup() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { signup } = useAuth()
  const accountType = searchParams.get('type') === 'industry' ? 'industry' : 'workshop'
  const accountLabel = accountType === 'industry' ? 'Industry' : 'Workshop'

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    workshopName: '',
    workshopAddress: '',
    mobile: '',
    pinCode: '',
    city: '',
    state: '',
    workshopType: 'CNC Machining',
    specialization: '',
    yearEstablished: '',
    password: '',
    confirmPassword: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }))
    }
    setError('')
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.name.trim()) errors.name = 'Full Name is required.'

    const usernameRegex = /^[a-zA-Z0-9_]{3,15}$/
    if (!formData.username.trim()) {
      errors.username = 'Username is required.'
    } else if (!usernameRegex.test(formData.username)) {
      errors.username = 'Username must be 3-15 chars (alphanumeric or underscore).'
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!formData.email.trim()) {
      errors.email = 'Email Address is required.'
    } else if (!emailRegex.test(formData.email)) {
      errors.email = 'Please enter a valid email address.'
    }

    if (!formData.workshopName.trim()) errors.workshopName = `${accountLabel} Name is required.`
    if (!formData.workshopAddress.trim()) errors.workshopAddress = `${accountLabel} Address is required.`

    if (!formData.password) {
      errors.password = 'Password is required.'
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!validateForm()) return

    setLoading(true)
    try {
      const result = await signup({
        name: formData.name.trim(),
        username: formData.username.trim().toLowerCase(),
        email: formData.email.trim().toLowerCase(),
        workshopName: formData.workshopName.trim(),
        workshopAddress: formData.workshopAddress.trim(),
        ...(accountType === 'workshop' ? {
          mobile: formData.mobile.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pinCode: formData.pinCode.trim(),
          workshopType: formData.workshopType.trim(),
          specialization: formData.specialization.trim(),
          yearEstablished: formData.yearEstablished.trim(),
        } : {}),
        password: formData.password,
        accountType
      })

      if (result.success) {
        navigate(result.redirectTo || '/login')
      } else {
        const errMsg = result.error || ''
        if (errMsg.toLowerCase().includes('email')) {
          setFieldErrors(prev => ({ ...prev, email: 'Email address is already in use.' }))
        } else if (errMsg.toLowerCase().includes('username')) {
          setFieldErrors(prev => ({ ...prev, username: 'Username is already taken.' }))
        } else {
          setError(errMsg || 'Registration failed. Please check details.')
        }
        setLoading(false)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setLoading(false)
    }
  }

  const inputBase =
    'w-full rounded-xl bg-white border border-[#E9E7E0] text-sm text-[#242522] placeholder-[#999A92] py-2.5 pl-10 pr-3.5 transition-colors duration-200 focus:outline-none focus:border-[#242522] focus:ring-2 focus:ring-[#242522]/10'

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row md:items-center md:justify-center md:p-6 bg-[#121315] md:bg-[linear-gradient(135deg,#99D6F2_0%,#EFE6FC_50%,#FFB58A_100%)] text-[#242522]">
      {/* Mobile-Only Native App Top Header */}
      <div className="md:hidden relative flex flex-col items-center justify-center px-6 pt-[max(2.25rem,env(safe-area-inset-top))] pb-6 text-center text-white overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-44 w-72 rounded-full opacity-35 blur-3xl"
          style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
        />
        <motion.button
          type="button"
          onClick={() => navigate('/')}
          whileTap={{ scale: 0.94 }}
          aria-label="Go to Mistry Gems Home"
          className="relative z-10 h-13 w-13 rounded-2xl bg-[#1C1E22] p-2 flex items-center justify-center mb-2.5 shadow-xl ring-1 ring-[#B89347]/60"
        >
          <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
        </motion.button>
        <h1 className="relative z-10 font-heading text-xl font-extrabold text-white">
          Create {accountLabel} Account
        </h1>
        <p className="relative z-10 text-xs text-white/70 mt-1">
          Set up your Mistry Gems mobile workspace
        </p>
      </div>

      <div className="flex-1 md:flex-none w-full md:max-w-2xl rounded-t-[32px] md:rounded-2xl overflow-hidden shadow-2xl border-t md:border border-[#E9E7E0] bg-white">
        {/* Mobile Sheet Handle */}
        <div className="md:hidden flex justify-center pt-3 pb-1">
          <div className="h-1.5 w-12 rounded-full bg-black/15" />
        </div>

        {/* Form Panel */}
        <div className="px-5 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] md:p-8 flex flex-col justify-center bg-white text-[#242522]">
          {/* Desktop Brand Header */}
          <div className="hidden md:flex flex-col items-center text-center mb-5">
            <motion.button
              type="button"
              layoutId="mg-brand-logo"
              onClick={() => navigate('/')}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              title="Back to Landing Page"
              aria-label="Go to Mistry Gems Landing Page"
              className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#171816] p-2 cursor-pointer shadow-md ring-1 ring-[#B89347]/30 hover:ring-[#B89347]"
            >
              <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
            </motion.button>
            <h1 className="font-sora text-2xl font-bold tracking-tight text-[#242522]">
              Create {accountLabel} Account
            </h1>
            <p className="mt-1 text-xs text-[#777970]">
              Set up your smart {accountType} management platform
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-center text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Full Name */}
            <div>
              <div className="relative">
                <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  className={inputBase}
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              {fieldErrors.name && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.name}</p>}
            </div>

            {/* 2. Username & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="relative">
                  <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type="text"
                    name="username"
                    placeholder="Username"
                    className={inputBase}
                    value={formData.username}
                    onChange={handleChange}
                    required
                  />
                </div>
                {fieldErrors.username && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.username}</p>}
              </div>

              <div>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type="email"
                    name="email"
                    placeholder="Email Address"
                    className={inputBase}
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                {fieldErrors.email && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.email}</p>}
              </div>
            </div>

            {/* 3. Workshop Name & Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="relative">
                  <Building size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type="text"
                    name="workshopName"
                    placeholder={`${accountLabel} Name`}
                    className={inputBase}
                    value={formData.workshopName}
                    onChange={handleChange}
                    required
                  />
                </div>
                {fieldErrors.workshopName && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.workshopName}</p>}
              </div>

              <div>
                <div className="relative">
                  <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type="text"
                    name="workshopAddress"
                    placeholder={`${accountLabel} Address`}
                    className={inputBase}
                    value={formData.workshopAddress}
                    onChange={handleChange}
                    required
                  />
                </div>
                {fieldErrors.workshopAddress && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.workshopAddress}</p>}
              </div>
            </div>

            {/* 7. Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Password (min 8 chars)"
                    className={`${inputBase} pr-10`}
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8B8CF] hover:text-[#F5F8FF]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.password && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.password}</p>}
              </div>

              <div>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8B8CF]" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Confirm Password"
                    className={`${inputBase} pr-10`}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8B8CF] hover:text-[#F5F8FF]"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && <p className="mt-1 pl-1 text-[11px] text-rose-400">{fieldErrors.confirmPassword}</p>}
              </div>
            </div>

            {/* Primary CTA Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#171816] px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-[#242522] focus:outline-none focus:ring-2 focus:ring-[#242522]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <span>Creating Account...</span>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="mt-5 border-t border-[#E9E7E0] pt-4 text-center">
            <p className="text-xs text-[#777970]">
              Already have a {accountType} account?{' '}
              <Link
                to={`/login?type=${accountType}`}
                className="font-semibold text-[#242522] underline hover:text-[#A9824D] transition-colors ml-1"
              >
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
