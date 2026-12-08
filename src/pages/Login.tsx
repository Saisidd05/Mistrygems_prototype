import React, { useState, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { Lock, User, ArrowRight, Mail } from 'lucide-react'
import { useAuth, getDashboardPath } from '../context/AuthContext'
import { GlowButton } from '../components/ui/GlowButton'
import { AnimatedBackground } from '../components/ui/AnimatedBackground'
import GoogleLoginButton from '../components/auth/GoogleLoginButton'
import { Modal } from '../components/ui/Modal'



export function Login() {
  const [searchParams] = useSearchParams()
  const [loginType, setLoginType] = useState<'workshop' | 'industry'>(
    searchParams.get('type') === 'industry' ? 'industry' : 'workshop'
  )
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Forgot Password state
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotSuccess, setForgotSuccess] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)

  const { login, isAuthenticated, isSessionReady, user } = useAuth()
  const navigate = useNavigate()

  // If already authenticated, redirect straight to dashboard
  useEffect(() => {
    if (isSessionReady && isAuthenticated && user) {
      navigate(getDashboardPath(user), { replace: true })
    }
  }, [isAuthenticated, isSessionReady, user, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await login(username, password)
      if (result.success) {
        navigate(result.redirectTo || '/login')
      } else {
        setError(result.error || 'Invalid username or password')
        setLoading(false)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotSuccess('')
    setForgotLoading(true)

    setTimeout(() => {
      setForgotSuccess(`Password reset instructions have been sent to ${forgotEmail}. Please check your inbox.`)
      setForgotLoading(false)
    }, 1500)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F7F6F2] text-[#242522]">
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl border border-[#E9E7E0] grid grid-cols-1 lg:grid-cols-2 bg-white">
        {/* Left: White Form Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center bg-white text-[#242522]">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-xl bg-[#171816] p-2 flex items-center justify-center mb-3">
              <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
            </div>
            <h1 className="text-2xl font-bold font-sora text-[#242522]">Welcome back</h1>
            <p className="text-xs text-[#777970] mt-1">
              Sign in to your {loginType === 'industry' ? 'Industry' : 'Workshop'} account
            </p>
          </div>

        {/* Two Sign-In Type Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/5 border border-glass/10 mb-6">
          <button
            type="button"
            onClick={() => { setLoginType('workshop'); setError('') }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
              loginType === 'workshop'
                ? 'bg-[#323232] text-[#DDD0C8] shadow-sm'
                : 'text-glass-dim hover:text-[#1F1F1F]'
            }`}
          >
            Workshop Sign In
          </button>
          <button
            type="button"
            onClick={() => { setLoginType('industry'); setError('') }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
              loginType === 'industry'
                ? 'bg-[#323232] text-[#DDD0C8] shadow-sm'
                : 'text-glass-dim hover:text-[#1F1F1F]'
            }`}
          >
            Industry Sign In
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center">
            {error}
          </div>
        )}

        {/* Manual Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username Field */}
          <div className="relative">
            <input
              type="text"
              id="login-username"
              className="peer glass-input pl-10 pt-5 pb-2 text-sm w-full bg-transparent"
              placeholder=" "
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
            <label
              htmlFor="login-username"
              className="absolute left-10 top-4 text-xs text-glass-dim transition-all duration-150 pointer-events-none
                peer-placeholder-shown:top-4.5 peer-placeholder-shown:text-xs
                peer-focus:top-1.5 peer-focus:text-[9px] peer-focus:text-accent
                peer-[&:not(:placeholder-shown)]:top-1.5 peer-[&:not(:placeholder-shown)]:text-[9px] peer-[&:not(:placeholder-shown)]:text-accent"
            >
              Username or Email
            </label>
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-glass-dim peer-focus:text-accent transition-colors" />
          </div>

          {/* Password Field */}
          <div className="relative">
            <input
              type="password"
              id="login-password"
              className="peer glass-input pl-10 pt-5 pb-2 text-sm w-full bg-transparent"
              placeholder=" "
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <label
              htmlFor="login-password"
              className="absolute left-10 top-4 text-xs text-glass-dim transition-all duration-150 pointer-events-none
                peer-placeholder-shown:top-4.5 peer-placeholder-shown:text-xs
                peer-focus:top-1.5 peer-focus:text-[9px] peer-focus:text-accent
                peer-[&:not(:placeholder-shown)]:top-1.5 peer-[&:not(:placeholder-shown)]:text-[9px] peer-[&:not(:placeholder-shown)]:text-accent"
            >
              Password
            </label>
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-glass-dim peer-focus:text-accent transition-colors" />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setForgotSuccess('')
                setForgotEmail('')
                setShowForgotModal(true)
              }}
              className="text-[11px] text-accent hover:text-[#1F1F1F] transition-colors"
            >
              Forgot Password?
            </button>
          </div>

          <GlowButton type="submit" size="lg" className="w-full mt-2" loading={loading} icon={<ArrowRight size={16} />}>
            Sign In as {loginType === 'industry' ? 'Industry' : 'Workshop'}
          </GlowButton>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="border-t border-glass/10" />
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#EFE9E4] px-3 text-[10px] text-glass-dim tracking-wider font-semibold rounded-full">
            OR CONTINUE WITH
          </span>
        </div>

        {/* Google Authentication Section */}
        <GoogleLoginButton registrationAccountType={loginType} />

        {/* Signup redirection link */}
        <div className="mt-6 text-center border-t border-[#E9E7E0] pt-5">
          <p className="text-xs text-[#777970]">
            New to Mistry Gems?{' '}
            <Link to="/signup?type=workshop" className="text-[#242522] font-semibold underline hover:text-[#A9824D] transition-colors ml-1">Create Workshop Account</Link>
            <span className="mx-1 text-[#777970]">or</span>
            <Link to="/signup?type=industry" className="text-[#242522] font-semibold underline hover:text-[#A9824D] transition-colors">Create Industry Account</Link>
          </p>
        </div>
        </div>

        {/* Right: Dark Graphite Info Panel */}
        <div className="hidden lg:flex flex-col justify-center p-10 bg-gradient-to-br from-[#242522] via-[#171816] to-[#111110] text-[#F1F0EA] relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[#A9824D]/15 blur-3xl" />
          <div className="space-y-4 relative z-10">
            {[
              { title: 'Smart Workshop Management', desc: 'Track manufacturing jobs, quotes, and invoices in one place.' },
              { title: 'Direct Industry Procurement', desc: 'Connect with verified MSMEs and request instant quotations.' },
              { title: 'GST-Ready Billing & Reports', desc: 'Automated tax calculations and real-time revenue analytics.' },
              { title: 'Live Production Updates', desc: 'Stay informed on order status, quality checks, and dispatch.' },
            ].map((item) => (
              <Link
                key={item.title}
                to="/#workflow"
                className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/10"
              >
                <div>
                  <p className="text-sm font-semibold text-[#F1F0EA]">{item.title}</p>
                  <p className="text-xs text-[#A3A49B] mt-0.5">{item.desc}</p>
                </div>
                <ArrowRight size={16} className="text-[#C5A16C] flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>



      {/* Forgot Password Modal */}
      <Modal open={showForgotModal} onClose={() => setShowForgotModal(false)} title="Reset Password">
        <form onSubmit={handleForgotPassword} className="space-y-4 pt-2">
          <p className="text-xs text-glass-dim leading-relaxed">
            Enter the email address registered with your account, and we'll send password recovery instructions.
          </p>

          {forgotSuccess ? (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs leading-relaxed text-center">
              {forgotSuccess}
            </div>
          ) : (
            <div className="relative">
              <input
                type="email"
                className="glass-input pl-10"
                placeholder="workshop@example.com"
                value={forgotEmail}
                onChange={e => setForgotEmail(e.target.value)}
                required
              />
              <Mail size={16} className="absolute left-3.5 top-3.5 text-glass-dim" />
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <GlowButton type="button" variant="outline" size="sm" onClick={() => setShowForgotModal(false)}>
              Cancel
            </GlowButton>
            {!forgotSuccess && (
              <GlowButton type="submit" size="sm" loading={forgotLoading}>
                Send Instructions
              </GlowButton>
            )}
          </div>
        </form>
      </Modal>
    </div>
  )
}
