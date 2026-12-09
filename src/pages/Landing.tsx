import React, { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  ArrowRight, Shield, Activity, ChevronRight,
  TrendingUp, FileText, Bell, Sparkles, Star, Briefcase, Quote
} from 'lucide-react'
import { VolumetricStudio } from '../components/ui/volumetric-studio'

const stats = [
  { value: '3.5x', label: 'Faster Job Processing', accent: 'text-[#F5C451]' },
  { value: '80%', label: 'Less Manual Work', accent: 'text-sky-400' },
  { value: '100%', label: 'Workflow Visibility', accent: 'text-emerald-400' },
  { value: '45%', label: 'Productivity Boost', accent: 'text-amber-300' },
]

const features = [
  {
    title: 'Job Management',
    desc: 'Live tables & Kanban boards for manufacturing orders.',
    icon: Briefcase,
    iconBg: 'bg-sky-500/15 border-sky-400/30 text-sky-400',
    hoverBorder: 'hover:border-sky-400/50',
  },
  {
    title: 'GST Quotations',
    desc: 'Precise quotations with automated tax calculation.',
    icon: FileText,
    iconBg: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400',
    hoverBorder: 'hover:border-emerald-400/50',
  },
  {
    title: 'Workflow Tracking',
    desc: 'Monitor production from raw material to dispatch.',
    icon: Activity,
    iconBg: 'bg-violet-500/15 border-violet-400/30 text-violet-400',
    hoverBorder: 'hover:border-violet-400/50',
  },
  {
    title: 'Reports & Analytics',
    desc: 'Revenue trends and completed job velocity charts.',
    icon: TrendingUp,
    iconBg: 'bg-amber-500/15 border-amber-400/30 text-[#F5C451]',
    hoverBorder: 'hover:border-[#F5C451]/50',
  },
  {
    title: 'Notifications',
    desc: 'Instant alerts for status transitions & quality checks.',
    icon: Bell,
    iconBg: 'bg-cyan-500/15 border-cyan-400/30 text-cyan-400',
    hoverBorder: 'hover:border-cyan-400/50',
  },
  {
    title: 'Customer Directory',
    desc: 'Central directory of clients and order histories.',
    icon: Shield,
    iconBg: 'bg-rose-500/15 border-rose-400/30 text-rose-400',
    hoverBorder: 'hover:border-rose-400/50',
  },
]

const workflowSteps = [
  'Customer Request',
  'Create Job',
  'GST Quotation',
  'Work In Progress',
  'Quality Check',
  'Dispatch & Invoice',
]

const testimonials = [
  {
    name: 'Rajesh Mehta',
    role: 'Managing Director, Precision CNC Works',
    quote: 'MistryGems cut our quotation turnaround from 2 days to 15 minutes. Every job on the shop floor is tracked in real time.',
  },
  {
    name: 'Ananya Sharma',
    role: 'Procurement Lead, Apex Industrial',
    quote: 'Finding verified MSME workshops and comparing GST-ready quotes has never been this seamless.',
  },
  {
    name: 'Vikram Patel',
    role: 'Founder, Patel Tooling & Dies',
    quote: 'Our team eliminated manual spreadsheets completely. Billing, inventory, and dispatch are finally unified.',
  },
]

export function Landing() {
  const navigate = useNavigate()
  const previewRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ['start end', 'end start'],
  })
  const previewY = useTransform(scrollYProgress, [0, 1], [30, -30])
  const previewRotateX = useTransform(scrollYProgress, [0, 0.5, 1], [6, 0, -4])

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
      {/* Preserved 3D WebGL Volumetric Studio Spotlight Background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <VolumetricStudio className="min-h-screen bg-black" />
      </div>

      {/* ── Floating Premium Navbar ── */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl px-6 py-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          className="flex items-center gap-3 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]"
          aria-label="Refresh home page"
        >
          <img src="/logo-icon.png" alt="Mistry Gems" className="w-9 h-9 object-contain" />
          <span className="text-base font-bold font-sora text-white">
            Mistry <span className="text-[#F5C451]">Gems</span>
          </span>
        </button>

        <div className="hidden md:flex items-center gap-7 text-xs font-semibold text-white/75">
          <a href="#features" className="hover:text-[#F5C451] transition-colors">Features</a>
          <a href="#workflow" className="hover:text-[#F5C451] transition-colors">Workflow</a>
          <a href="#testimonials" className="hover:text-[#F5C451] transition-colors">Testimonials</a>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-all hover:border-[#F5C451]/60 hover:bg-white/10"
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#D97706] px-4 py-2 text-xs font-bold text-black shadow-lg shadow-[#F5C451]/20 transition-all hover:brightness-110"
          >
            Get Started
            <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* ══════════════════════════════════════════
          SECTION 1 — HERO & DASHBOARD PREVIEW
      ══════════════════════════════════════════ */}
      <section className="relative z-10 pt-28 pb-14 px-6 max-w-6xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex items-center gap-2 rounded-full border border-[#F5C451]/30 bg-[#F5C451]/10 px-3.5 py-1.5 text-xs font-medium text-[#F5C451] mb-6"
        >
          <Sparkles size={13} />
          Connecting Industries with Manufacturing MSMEs
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="text-4xl sm:text-5xl md:text-6xl font-bold font-sora tracking-tight leading-tight text-white max-w-4xl mx-auto"
        >
          Smart Workshop{' '}
          <span className="bg-gradient-to-r from-[#F5C451] via-amber-300 to-sky-400 bg-clip-text text-transparent">
            Command Center
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 text-sm sm:text-base text-white/70 max-w-2xl mx-auto leading-relaxed"
        >
          Discover manufacturing partners, simplify GST quotations, manage production jobs, and build stronger industrial relationships through MistryGems.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5"
        >
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#D97706] px-6 py-3.5 text-sm font-bold text-black shadow-xl shadow-[#F5C451]/20 transition-all hover:-translate-y-0.5 hover:brightness-110"
          >
            Get Started Free
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-sky-400/60 hover:bg-white/10"
          >
            Log In to Workspace
          </button>
        </motion.div>

        {/* 4 Statistics Panels */}
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-4 text-center transition-colors hover:border-[#F5C451]/40"
            >
              <p className={`text-2xl sm:text-3xl font-bold font-sora ${s.accent}`}>{s.value}</p>
              <p className="mt-1 text-xs text-white/65">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Floating Dashboard Preview with Scroll Parallax */}
        <div ref={previewRef} className="mt-12 [perspective:1200px]">
          <motion.div
            style={{ y: previewY, rotateX: previewRotateX }}
            className="rounded-2xl border border-white/15 bg-white/[0.04] backdrop-blur-xl p-5 sm:p-6 shadow-2xl text-left"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 text-xs font-mono text-white/60">mistrygems.app/dashboard</span>
              </div>
              <span className="text-[11px] font-semibold text-[#F5C451]">Live Preview</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {[
                { label: 'Active Jobs', val: '12 Orders', color: 'text-sky-400' },
                { label: 'Monthly Revenue', val: '₹4,65,000', color: 'text-emerald-400' },
                { label: 'Workforce Active', val: '6 Staff', color: 'text-[#F5C451]' },
                { label: 'Delivery Rate', val: '98.4%', color: 'text-violet-400' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                  <p className="text-[11px] text-white/60">{m.label}</p>
                  <p className={`mt-1 text-base font-bold font-sora ${m.color}`}>{m.val}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 2 — FEATURES & WORKFLOW
      ══════════════════════════════════════════ */}
      <section id="features" className="relative z-10 py-14 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-400">
            Platform Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-sora text-white">
            Everything to Run a <span className="text-[#F5C451]">Smart Workshop</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 [perspective:1200px]">
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 36, scale: 0.94 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -6, scale: 1.02 }}
                className={`group rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-5 transition-colors ${f.hoverBorder}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${f.iconBg}`}>
                    <Icon size={20} />
                  </div>
                  <ArrowRight size={15} className="text-white/30 transition-all group-hover:translate-x-1 group-hover:text-[#F5C451]" />
                </div>
                <h3 className="text-sm font-bold font-sora text-white">{f.title}</h3>
                <p className="mt-1.5 text-xs text-white/65 leading-relaxed">{f.desc}</p>
              </motion.div>
            )
          })}
        </div>

        {/* Workflow Timeline */}
        <div id="workflow" className="space-y-5 pt-4">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center rounded-full border border-[#F5C451]/30 bg-[#F5C451]/10 px-3 py-1 text-xs font-semibold text-[#F5C451]">
              Workflow Journey
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-sora text-white">
              Step-by-Step <span className="text-sky-400">Production</span>
            </h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-5"
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold">
              {workflowSteps.map((step, i, arr) => (
                <React.Fragment key={step}>
                  <span className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-white transition-colors hover:border-[#F5C451]/60 hover:text-[#F5C451] whitespace-nowrap">
                    {step}
                  </span>
                  {i < arr.length - 1 && <ChevronRight size={14} className="text-[#F5C451] flex-shrink-0" />}
                </React.Fragment>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 3 — TESTIMONIALS & FINAL CTA
      ══════════════════════════════════════════ */}
      <section id="testimonials" className="relative z-10 py-14 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            Trusted by MSMEs
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-sora text-white">
            What Workshop Owners <span className="text-[#F5C451]">Say</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-5 flex flex-col justify-between space-y-4 transition-colors hover:border-[#F5C451]/40"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1 text-[#F5C451]">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} size={13} fill="currentColor" />
                    ))}
                  </div>
                  <Quote size={16} className="text-white/25" />
                </div>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">"{t.quote}"</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-xs font-bold text-white">{t.name}</p>
                <p className="text-[11px] text-white/55">{t.role}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Final CTA */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-[#F5C451]/35 bg-gradient-to-br from-white/[0.06] to-black/70 backdrop-blur-xl p-8 sm:p-12 text-center space-y-5"
        >
          <h2 className="text-2xl sm:text-4xl font-bold font-sora text-white">
            Ready to Modernize <span className="text-[#F5C451]">Your Workshop?</span>
          </h2>
          <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto">
            Join MistryGems today and streamline your jobs, GST quotations, inventory, and industry orders.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#D97706] px-6 py-3 text-sm font-bold text-black shadow-lg shadow-[#F5C451]/20 transition-all hover:brightness-110"
            >
              Get Started Now
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-white/10"
            >
              Sign In
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  )
}

export default Landing
