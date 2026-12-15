import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

type NavTheme = 'transparent' | 'light' | 'dark'
type DashboardTab = 'jobs' | 'quotes' | 'workforce'

const workflowStages = [
  {
    code: 'STAGE 01 / CUSTOMER REQUEST',
    title: 'Customer Request & Drawing Intake',
    desc: 'Buyers submit drawings, material specs, quantities, and deadlines directly through MistryGems.',
    record: 'RFQ #RFQ-2026-312',
    role: 'Buyer / Estimator',
    badge: 'RFQ LOGGED',
    artifacts: [
      ['BUYER', 'Apex Industrial, Pune'],
      ['PART', 'EN8 Step Drive Shaft (Ø45 × 320mm)'],
      ['BATCH', '120 Units • ±0.02 mm'],
    ],
  },
  {
    code: 'STAGE 02 / CREATE JOB',
    title: 'Digital Job Card & Bay Allocation',
    desc: 'Convert requirements into shop-floor job cards and assign batches to lathe or CNC bays.',
    record: 'Job Card #ORD-2026-104',
    role: 'Workshop Supervisor',
    badge: 'JOB CREATED',
    artifacts: [
      ['ORDER ID', 'ORD-2026-104 (High Priority)'],
      ['ASSIGNED BAY', 'HMT Heavy Center Lathe #02'],
      ['RAW STOCK', '180 kg EN8 Bright Bar'],
    ],
  },
  {
    code: 'STAGE 03 / GST QUOTATION',
    title: 'Automated GST Quotation & Tax Split',
    desc: 'Compute CGST + SGST or IGST splits automatically and send branded GST quotes in minutes.',
    record: 'Quotation #QT-26-0891',
    role: 'Commercial Desk',
    badge: 'GST VERIFIED',
    artifacts: [
      ['HSN CODE', '8483 — Transmission Shafts'],
      ['SUBTOTAL', '₹60,000.00'],
      ['TOTAL (18% GST)', '₹70,800.00'],
    ],
  },
  {
    code: 'STAGE 04 / WORK IN PROGRESS',
    title: 'Live Turning & Shift Progress',
    desc: 'Track completed piece counts and machine progress in real time without manual follow-ups.',
    record: '86 / 120 Units Turned',
    role: 'Machine Operator',
    badge: 'IN PROGRESS',
    artifacts: [
      ['OPERATION', 'Finish Step Turning'],
      ['PROGRESS', '86 / 120 Nos (72%)'],
      ['REJECTION', '0 Units (100% Yield)'],
    ],
  },
  {
    code: 'STAGE 05 / QUALITY CHECK',
    title: 'Micrometer Tolerance Sign-Off',
    desc: 'Log micrometer and bore-gauge readings against drawing tolerances before packing.',
    record: 'QC Report #QC-104-PASS',
    role: 'QC Inspector',
    badge: 'QC PASSED',
    artifacts: [
      ['MEASURED OD', 'Ø44.99 mm (±0.02 mm)'],
      ['LOT CHECKED', '120 / 120 Pieces'],
      ['STATUS', 'Cleared for Dispatch'],
    ],
  },
  {
    code: 'STAGE 06 / DISPATCH & INVOICE',
    title: 'Dispatch Challan & GST Tax Invoice',
    desc: 'Generate GST invoices and delivery challans straight from completed jobs with instant buyer alerts.',
    record: 'Invoice #INV-26/0419',
    role: 'Dispatch & Billing',
    badge: 'DISPATCHED',
    artifacts: [
      ['INVOICE NO.', 'INV-26/0419'],
      ['PACKING', '2 Wooden Crates • 168 kg'],
      ['RECEIVABLE', '₹70,800.00 Posted'],
    ],
  },
]

const workflowStepLabels = [
  'Customer Request',
  'Create Job',
  'GST Quotation',
  'Work In Progress',
  'Quality Check',
  'Dispatch & Invoice',
]

export function Landing() {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [navTheme, setNavTheme] = useState<NavTheme>('transparent')
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('jobs')
  const [workflowIdx, setWorkflowIdx] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const ytContainerRef = useRef<HTMLDivElement>(null)
  const [videoPlaying, setVideoPlaying] = useState(false)

  // Official YouTube IFrame Player API — guaranteed infinite loop, never stops, hides player whenever not actively playing
  useEffect(() => {
    let player: any = null
    let loopChecker: number | undefined
    let destroyed = false

    const initPlayer = () => {
      if (destroyed || !ytContainerRef.current || !(window as any).YT?.Player) return
      player = new (window as any).YT.Player(ytContainerRef.current, {
        videoId: 'Lg9aROH-aig',
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          start: 12,
          origin: window.location.origin,
        },
        events: {
          onReady: (e: any) => {
            e.target.mute()
            e.target.seekTo(12, true)
            e.target.playVideo()
            // Check every 300ms: never stay paused, and seamlessly loop 0.8s before the end
            loopChecker = window.setInterval(() => {
              if (!player || typeof player.getDuration !== 'function') return
              const state = typeof player.getPlayerState === 'function' ? player.getPlayerState() : 1
              if (state === 2 || state === 5 || state === -1) {
                player.mute()
                player.playVideo()
              }
              const dur = player.getDuration()
              const cur = player.getCurrentTime()
              if (dur > 14 && cur >= dur - 0.8) {
                player.seekTo(12, true)
                player.playVideo()
              }
            }, 300)
          },
          onStateChange: (e: any) => {
            const YT = (window as any).YT
            if (!YT) return
            if (e.data === YT.PlayerState.PLAYING) {
              setVideoPlaying(true)
            } else if (e.data === YT.PlayerState.ENDED) {
              e.target.seekTo(12, true)
              e.target.playVideo()
            } else if (e.data === YT.PlayerState.PAUSED) {
              e.target.playVideo()
            }
          },
        },
      })
    }

    if ((window as any).YT?.Player) {
      initPlayer()
    } else {
      const prevCallback = (window as any).onYouTubeIframeAPIReady
      ;(window as any).onYouTubeIframeAPIReady = () => {
        if (typeof prevCallback === 'function') prevCallback()
        initPlayer()
      }
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script')
        tag.src = 'https://www.youtube.com/iframe_api'
        tag.async = true
        document.head.appendChild(tag)
      }
    }

    const ensurePlaying = () => {
      try {
        if (player && typeof player.playVideo === 'function') {
          player.mute()
          player.playVideo()
        }
      } catch {
        // ignore
      }
    }

    document.addEventListener('visibilitychange', ensurePlaying)
    window.addEventListener('focus', ensurePlaying)

    return () => {
      destroyed = true
      document.removeEventListener('visibilitychange', ensurePlaying)
      window.removeEventListener('focus', ensurePlaying)
      if (loopChecker) window.clearInterval(loopChecker)
      try {
        player?.destroy?.()
      } catch {
        // ignore
      }
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY
      if (scrollY < 60) {
        setNavTheme('transparent')
        return
      }

      const sections = rootRef.current?.querySelectorAll<HTMLElement>('section[data-nav-theme]')
      let current: NavTheme = 'light'
      const triggerPoint = scrollY + 90
      sections?.forEach((sec) => {
        const top = sec.offsetTop
        const height = sec.offsetHeight
        if (triggerPoint >= top && triggerPoint < top + height) {
          const t = sec.getAttribute('data-nav-theme') as NavTheme | null
          if (t) current = t === 'transparent' ? 'dark' : t
        }
      })
      setNavTheme(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible')
        })
      },
      { threshold: 0.1 }
    )

    root.querySelectorAll('.reveal-section').forEach((el) => revealObserver.observe(el))
    return () => revealObserver.disconnect()
  }, [])

  const activeStage = workflowStages[workflowIdx]
  const stepWorkflow = (delta: number) => {
    setWorkflowIdx((prev) => (prev + delta + workflowStages.length) % workflowStages.length)
  }

  const navBarClasses =
    navTheme === 'transparent'
      ? 'bg-[#121315]/75 backdrop-blur-md border-b border-white/10'
      : 'bg-[#121315]/92 backdrop-blur-md border-b border-[#26292E]'

  return (
    <div
      ref={rootRef}
      className="mg-editorial-landing relative min-h-screen bg-[#121315] text-[#141517] antialiased selection:bg-[#B89347] selection:text-white"
    >
      {/* ─── FULL-PAGE FIXED INFINITE-LOOPING VIDEO BACKGROUND (YT Player API) ── */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#121315]" aria-hidden="true">
        <div
          className={`pointer-events-none absolute top-1/2 left-1/2 min-w-full min-h-full w-[177.78vh] h-[56.25vw] -translate-x-1/2 -translate-y-1/2 scale-125 transition-opacity duration-500 ${
            videoPlaying ? 'opacity-65' : 'opacity-0'
          }`}
        >
          <div ref={ytContainerRef} className="h-full w-full pointer-events-none" />
        </div>
        <div className="absolute inset-0 bg-[#121315]/45" />
      </div>
      <style>{`
        .mg-editorial-landing {
          font-family: 'Inter', sans-serif;
          overflow-x: clip;
        }
        .mg-editorial-landing .font-display {
          font-family: 'Plus Jakarta Sans', sans-serif;
          letter-spacing: -0.025em;
        }
        .mg-editorial-landing .font-mono-tabular {
          font-family: 'JetBrains Mono', ui-monospace, monospace;
          font-variant-numeric: tabular-nums;
        }
        .mg-editorial-landing .bg-engineering-grid-dark {
          background-image:
            linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
          background-size: 64px 64px;
        }
        .mg-editorial-landing .reveal-section {
          opacity: 0;
          transform: translateY(14px);
          transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .mg-editorial-landing .reveal-section.is-visible {
          opacity: 1;
          transform: translateY(0);
        }
        .mg-editorial-landing .corner-tick {
          position: relative;
        }
        .mg-editorial-landing .corner-tick::before {
          content: '';
          position: absolute;
          top: -1px;
          left: -1px;
          width: 9px;
          height: 9px;
          border-top: 1.5px solid #99D6F2;
          border-left: 1.5px solid #FFB58A;
          pointer-events: none;
        }
        /* Pastel Login-Background Gradient Font Color across Landing Page */
        .mg-editorial-landing h1,
        .mg-editorial-landing h2,
        .mg-editorial-landing h3,
        .mg-editorial-landing h4,
        .mg-editorial-landing p,
        .mg-editorial-landing blockquote,
        .mg-editorial-landing td,
        .mg-editorial-landing th,
        .mg-editorial-landing span,
        .mg-editorial-landing a,
        .mg-editorial-landing div {
          color: #EFE6FC;
        }
        .mg-editorial-landing h1,
        .mg-editorial-landing h2,
        .mg-editorial-landing h3,
        .mg-editorial-landing h1 span,
        .mg-editorial-landing h2 span,
        .mg-editorial-landing .font-mono-tabular {
          background: linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent !important;
          color: transparent !important;
        }
        .mg-editorial-landing p,
        .mg-editorial-landing blockquote,
        .mg-editorial-landing td,
        .mg-editorial-landing th,
        .mg-editorial-landing a,
        .mg-editorial-landing button {
          background: linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .mg-editorial-landing .mg-cta-solid {
          background: linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%) !important;
          -webkit-background-clip: border-box !important;
          background-clip: border-box !important;
          -webkit-text-fill-color: #121315 !important;
          color: #121315 !important;
        }
        .mg-editorial-landing .mg-cta-solid span {
          background: none !important;
          -webkit-background-clip: border-box !important;
          background-clip: border-box !important;
          -webkit-text-fill-color: #121315 !important;
          color: #121315 !important;
        }
      `}</style>

      {/* ─── STICKY ADAPTIVE NAVBAR ──────────────────────────────────────── */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${navBarClasses}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <a href="#hero" className="flex items-center gap-3 group focus:outline-none">
            <motion.div
              layoutId="mg-brand-logo"
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              className="w-9 h-9 border border-[#B89347]/85 bg-[#121315] flex items-center justify-center rounded-[3px] p-1"
            >
              <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg tracking-tight leading-none">
                Mistry <span className="text-[#B89347]">Gems</span>
              </span>
              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] opacity-65 mt-1">
                MSME Manufacturing
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#command-center" className="hover:text-[#B89347] transition-colors">Command Center</a>
            <a href="#features" className="hover:text-[#B89347] transition-colors">Features</a>
            <a href="#workflow" className="hover:text-[#B89347] transition-colors">Workflow</a>
            <a href="#testimonials" className="hover:text-[#B89347] transition-colors">Testimonials</a>
          </nav>

          <div className="hidden sm:flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-sm font-medium opacity-90 hover:opacity-100 hover:text-[#B89347] transition-colors"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="mg-cta-solid px-4 py-2.5 font-semibold text-sm rounded-[4px] transition-transform hover:scale-[1.02] inline-flex items-center gap-1.5"
            >
              <span>Get Started Free</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-[4px] border border-current/20"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.75" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#121315] text-[#F2F1EC] border-t border-[#2A2D33] px-4 pt-4 pb-6 space-y-3">
            {[
              ['#command-center', 'Command Center'],
              ['#features', 'Features'],
              ['#workflow', 'Workflow'],
              ['#testimonials', 'Testimonials'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm border-b border-[#1C1E22]"
              >
                {label}
              </a>
            ))}
            <div className="pt-3 flex flex-col gap-2.5">
              <button type="button" onClick={() => navigate('/login')} className="w-full py-2.5 text-center text-sm border border-[#2A2D33] rounded-[4px]">
                Log In
              </button>
              <button type="button" onClick={() => navigate('/signup')} className="w-full py-2.5 text-center text-sm font-semibold bg-[#B89347] text-[#0D0E10] rounded-[4px]">
                Get Started Free →
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ─── 1. HERO (Transparent over Full-Page Looping Video) ──────────── */}
      <section
        id="hero"
        data-nav-theme="transparent"
        className="relative z-10 min-h-[90vh] bg-transparent text-[#F2F1EC] flex flex-col justify-between overflow-hidden pt-24"
      >
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-[#121315]/88 via-[#121315]/60 to-[#121315]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121315]/85 via-transparent to-[#121315]/45" />
          <div className="absolute inset-0 bg-engineering-grid-dark opacity-70" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full my-auto py-12 lg:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-3 px-3.5 py-1.5 border border-[#2A2D33] bg-[#121315]/90 rounded-[3px] mb-6">
              <span className="w-2 h-2 bg-[#B89347] inline-block" />
              <span className="font-mono-tabular text-xs uppercase tracking-[0.14em] text-[#C9A255]">
                Connecting Industries with Manufacturing MSMEs
              </span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[62px] !text-[#F2F1EC] leading-[1.06] tracking-[-0.03em] mb-5">
              Smart Workshop <span className="text-[#C9A255]">Command Center</span>
            </h1>

            <p className="text-base sm:text-lg text-[#A8ADB7] leading-relaxed max-w-xl mb-8">
              Simplify GST quotations, track lathe &amp; CNC production jobs, and connect directly with verified industrial buyers.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="mg-cta-solid px-7 py-3.5 font-semibold text-sm sm:text-base rounded-[4px] transition-transform hover:scale-[1.02] inline-flex items-center justify-center gap-2"
              >
                <span>Get Started Free</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-7 py-3.5 border border-[#2A2D33] hover:border-[#B89347]/70 bg-[#121315]/85 text-[#F2F1EC] font-medium text-sm sm:text-base rounded-[4px] transition-colors"
              >
                Log In to Workspace
              </button>
            </div>
          </div>
        </div>

        {/* 4-Metric Architectural Strip */}
        <div className="relative z-10 border-t border-white/15 bg-[#0D0E10]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              <div className="py-5 lg:pr-8">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#C9A255]">3.5x</span>
                <span className="block text-xs sm:text-sm text-[#C8CCD4] mt-1">Faster Job Processing</span>
              </div>
              <div className="py-5 lg:px-8">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F2F1EC]">80%</span>
                <span className="block text-xs sm:text-sm text-[#C8CCD4] mt-1">Less Manual Work</span>
              </div>
              <div className="py-5 lg:px-8">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F2F1EC]">100%</span>
                <span className="block text-xs sm:text-sm text-[#C8CCD4] mt-1">Workflow Visibility</span>
              </div>
              <div className="py-5 lg:pl-8">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#C9A255]">45%</span>
                <span className="block text-xs sm:text-sm text-[#C8CCD4] mt-1">Productivity Boost</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. COMPACT COMMAND CENTER LIVE PREVIEW ──────────────────────── */}
      <section id="command-center" data-nav-theme="dark" className="relative z-10 bg-[#121315]/72 backdrop-blur-sm py-16 lg:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="flex flex-col md:flex-row md:items-end justify-between pb-6 mb-8 border-b border-[#DCDAD3] gap-4">
            <div>
              <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-2">
                01 / WORKSHOP COMMAND CENTER
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl !text-[#141517]">
                Real-time shop-floor visibility in one console.
              </h2>
            </div>

            <div className="flex items-center bg-[#17191C] p-1 rounded-[3px] border border-white/15 text-xs font-medium self-start">
              {[
                { key: 'jobs' as const, label: 'Active Jobs (12)' },
                { key: 'quotes' as const, label: 'GST Quotations' },
                { key: 'workforce' as const, label: 'Workforce (6)' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setDashboardTab(t.key)}
                  className={`px-3 py-1.5 rounded-[2px] transition-colors ${
                    dashboardTab === t.key ? 'mg-cta-solid font-semibold' : ''
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#17191C]/88 border border-white/15 rounded-[4px] overflow-hidden backdrop-blur-md">
            <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-white/15 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
              <div className="p-5">
                <div className="text-xs uppercase text-[#52565E] mb-1">Active Jobs</div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#141517]">12 Orders</div>
              </div>
              <div className="p-5">
                <div className="text-xs uppercase text-[#52565E] mb-1">Monthly Revenue</div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#141517]">₹4,65,000</div>
              </div>
              <div className="p-5">
                <div className="text-xs uppercase text-[#52565E] mb-1">Workforce Active</div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#141517]">6 Staff</div>
              </div>
              <div className="p-5">
                <div className="text-xs uppercase text-[#52565E] mb-1">Delivery Rate</div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#141517]">98.4%</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {dashboardTab === 'jobs' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/15 text-[11px] font-mono-tabular uppercase text-[#52565E]">
                      <th className="py-3 px-5">Order ID</th>
                      <th className="py-3 px-5">Component</th>
                      <th className="py-3 px-5">Machine Bay</th>
                      <th className="py-3 px-5">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2]">
                    <tr>
                      <td className="py-3.5 px-5 font-mono-tabular font-medium">ORD-2026-104</td>
                      <td className="py-3.5 px-5">EN8 Drive Shaft — 120 pcs (±0.02 mm)</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs text-[#52565E]">HMT Lathe #02</td>
                      <td className="py-3.5 px-5"><span className="px-2.5 py-1 text-xs bg-amber-50 text-[#9A7835] border border-[#B89347]/30 rounded-[2px]">In Progress (72%)</span></td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-mono-tabular font-medium">ORD-2026-107</td>
                      <td className="py-3.5 px-5">SS304 Hydraulic Valve Flange — 60 pcs</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs text-[#52565E]">CNC Center #01</td>
                      <td className="py-3.5 px-5"><span className="px-2.5 py-1 text-xs bg-sky-50 text-sky-800 border border-sky-200 rounded-[2px]">Quality Check</span></td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-mono-tabular font-medium">ORD-2026-109</td>
                      <td className="py-3.5 px-5">Phosphor Bronze Bushing — 250 pcs</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs text-[#52565E]">Center Lathe #04</td>
                      <td className="py-3.5 px-5"><span className="px-2.5 py-1 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-[2px]">Dispatch Ready</span></td>
                    </tr>
                  </tbody>
                </table>
              )}

              {dashboardTab === 'quotes' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/15 text-[11px] font-mono-tabular uppercase text-[#52565E]">
                      <th className="py-3 px-5">Quote No.</th>
                      <th className="py-3 px-5">Client</th>
                      <th className="py-3 px-5">Amount (Incl. 18% GST)</th>
                      <th className="py-3 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2]">
                    <tr>
                      <td className="py-3.5 px-5 font-mono-tabular font-medium">QT-26-0891</td>
                      <td className="py-3.5 px-5">Apex Industrial Equipment</td>
                      <td className="py-3.5 px-5 font-mono-tabular">₹1,71,100.00</td>
                      <td className="py-3.5 px-5"><span className="px-2.5 py-1 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-[2px]">Converted to Job</span></td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-mono-tabular font-medium">QT-26-0894</td>
                      <td className="py-3.5 px-5">Kaveri Hydraulics, Coimbatore</td>
                      <td className="py-3.5 px-5 font-mono-tabular">₹1,08,560.00</td>
                      <td className="py-3.5 px-5"><span className="px-2.5 py-1 text-xs bg-amber-50 text-[#9A7835] border border-[#B89347]/30 rounded-[2px]">Sent to Buyer</span></td>
                    </tr>
                  </tbody>
                </table>
              )}

              {dashboardTab === 'workforce' && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/15 text-[11px] font-mono-tabular uppercase text-[#52565E]">
                      <th className="py-3 px-5">Operator</th>
                      <th className="py-3 px-5">Role</th>
                      <th className="py-3 px-5">Machine</th>
                      <th className="py-3 px-5">Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2]">
                    <tr>
                      <td className="py-3.5 px-5 font-medium">Rameshwar Jadhav</td>
                      <td className="py-3.5 px-5 text-[#52565E]">Senior Lathe Machinist</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs">HMT Lathe #02</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs text-emerald-700">42 / 45 pcs</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-medium">Karthik Subramanian</td>
                      <td className="py-3.5 px-5 text-[#52565E]">CNC Programmer</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs">CNC Center #01</td>
                      <td className="py-3.5 px-5 font-mono-tabular text-xs text-emerald-700">60 / 60 pcs</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. CORE PLATFORM FEATURES + GST BILL PREVIEW ────────────────── */}
      <section id="features" data-nav-theme="dark" className="relative z-10 bg-[#121315]/68 backdrop-blur-sm py-16 lg:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="mb-10">
            <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-2">
              02 / CORE CAPABILITIES
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl !text-[#141517]">
              Everything to Run a Smart Workshop
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Compact GST Quotation Bill Preview */}
            <div className="lg:col-span-4 border border-white/15 bg-[#17191C]/90 rounded-[4px] overflow-hidden backdrop-blur-md">
              <div className="bg-[#121315] text-[#F2F1EC] px-4 py-3 flex items-center justify-between border-b border-[#B89347]/40">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-[2px] bg-[#1C1E22] border border-[#B89347]/60 p-0.5 flex items-center justify-center">
                    <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#C9A255] font-semibold">GST QUOTATION BILL</div>
                </div>
                <span className="font-mono-tabular text-[10px] text-[#F2F1EC]">QT-26-0891</span>
              </div>
              <div className="p-4 space-y-2.5 font-mono-tabular text-[11px] text-[#2E3137]">
                <div className="flex justify-between pb-2 border-b border-[#DCDAD3]">
                  <span className="font-sans font-semibold text-xs text-[#141517]">Apex Industrial, Pune</span>
                  <span className="text-[#9A7835]">HSN 8483</span>
                </div>
                <div className="flex justify-between"><span>EN8 Bright Bar (180 kg)</span><span>₹20,700</span></div>
                <div className="flex justify-between"><span>CNC / Lathe Turning (48h)</span><span>₹31,200</span></div>
                <div className="flex justify-between"><span>Threading &amp; QC</span><span>₹8,100</span></div>
                <div className="pt-2 border-t border-[#DCDAD3] flex justify-between text-[#52565E]">
                  <span>GST (18%)</span><span>₹10,800</span>
                </div>
                <div className="pt-2 border-t border-[#141517] flex justify-between text-xs font-bold text-[#141517]">
                  <span>GRAND TOTAL</span><span className="text-[#9A7835]">₹70,800.00</span>
                </div>
              </div>
            </div>

            {/* Right: 4 Crisp Capabilities Grid */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 border border-white/15 bg-[#17191C]/88 divide-y sm:divide-y-0 sm:divide-x divide-white/15 backdrop-blur-md">
              {[
                { num: '02.1', title: 'Job Management', desc: 'Live tables & Kanban boards to schedule lathe and CNC bays without paperwork.' },
                { num: '02.2', title: 'GST Quotations', desc: 'Automated CGST/SGST & IGST splits with instant GST-ready PDF exports.' },
                { num: '02.3', title: 'Workflow Tracking', desc: 'Monitor every batch from raw stock cutting to micrometer QC and dispatch.' },
                { num: '02.4', title: 'Clients & Analytics', desc: 'Central GSTIN customer directory, monthly revenue velocity, and instant alerts.' },
              ].map((feat) => (
                <div key={feat.num} className="p-6 border-b border-[#DCDAD3] last:border-b-0">
                  <div className="font-mono-tabular text-xs text-[#9A7835] font-semibold mb-2">{feat.num}</div>
                  <h3 className="font-display font-bold text-lg !text-[#141517] mb-1.5">{feat.title}</h3>
                  <p className="text-sm text-[#52565E] leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. INTERACTIVE 6-STAGE PRODUCTION WORKFLOW ──────────────────── */}
      <section id="workflow" data-nav-theme="dark" className="relative z-10 bg-[#121315]/65 text-[#F2F1EC] py-16 lg:py-20 border-b border-[#1C1E22] overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="pb-6 mb-8 border-b border-[#1C1E22]">
            <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#C9A255] font-semibold mb-2">
              03 / WORKFLOW JOURNEY
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl !text-[#F2F1EC]">
              Step-by-Step <span className="text-[#C9A255]">Production</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-[#2A2D33] bg-[#0D0E10] divide-y sm:divide-y-0 sm:divide-x divide-[#2A2D33] mb-6">
            {workflowStepLabels.map((label, idx) => {
              const active = idx === workflowIdx
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setWorkflowIdx(idx)}
                  className={`text-left p-4 border-b-2 transition-colors ${
                    active ? 'bg-[#1C1E22] border-[#B89347]' : 'hover:bg-[#1C1E22]/60 border-transparent'
                  }`}
                >
                  <div className={`font-mono-tabular text-xs mb-1 ${active ? 'text-[#C9A255]' : 'text-[#989DA6]'}`}>0{idx + 1}</div>
                  <div className="font-display font-semibold text-xs sm:text-sm text-[#F2F1EC]">{label}</div>
                </button>
              )
            })}
          </div>

          <div className="border border-[#2A2D33] bg-[#17191C] rounded-[4px] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#2A2D33]">
              <div>
                <div className="font-mono-tabular text-xs text-[#C9A255] uppercase mb-2">{activeStage.code}</div>
                <h3 className="font-display font-bold text-xl sm:text-2xl !text-[#F2F1EC] mb-3">{activeStage.title}</h3>
                <p className="text-[#A8ADB7] text-sm sm:text-base leading-relaxed">{activeStage.desc}</p>
              </div>
              <div className="flex items-center justify-between pt-6 mt-6 border-t border-[#2A2D33]">
                <button
                  type="button"
                  onClick={() => stepWorkflow(-1)}
                  className="px-3.5 py-2 border border-[#2A2D33] hover:border-[#B89347] text-xs font-mono-tabular uppercase text-[#F2F1EC] rounded-[3px]"
                >
                  ← Prev
                </button>
                <span className="font-mono-tabular text-xs text-[#989DA6]">0{workflowIdx + 1} / 06</span>
                <button
                  type="button"
                  onClick={() => stepWorkflow(1)}
                  className="px-3.5 py-2 bg-[#B89347] hover:bg-[#C9A255] text-[#0D0E10] font-semibold text-xs font-mono-tabular uppercase rounded-[3px]"
                >
                  Next →
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#0D0E10] p-6 sm:p-8 space-y-2.5 font-mono-tabular text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#1C1E22]">
                <span className="text-[#989DA6]">LIVE RECORD</span>
                <span className="text-[#C9A255]">{activeStage.badge}</span>
              </div>
              {activeStage.artifacts.map(([key, val]) => (
                <div key={key} className="p-2.5 bg-[#121315] border border-[#1C1E22] rounded-[2px]">
                  <div className="text-[10px] text-[#787D87]">{key}</div>
                  <div className="text-[#F2F1EC] font-medium mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 5. TESTIMONIALS ─────────────────────────────────────────────── */}
      <section id="testimonials" data-nav-theme="dark" className="relative z-10 bg-[#121315]/72 backdrop-blur-sm py-16 lg:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="mb-8">
            <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-2">
              04 / TRUSTED BY MSMES
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl !text-[#141517]">
              What Workshop Owners <span className="text-[#9A7835]">Say</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border border-white/15 bg-[#17191C]/88 divide-y lg:divide-y-0 lg:divide-x divide-white/15 backdrop-blur-md">
            {[
              {
                quote: '“MistryGems cut our quotation turnaround from 2 days to 15 minutes. Every job on the floor is tracked live.”',
                name: 'Rajesh Mehta',
                role: 'MD, Precision CNC Works',
              },
              {
                quote: '“Finding verified MSME workshops and comparing GST-ready quotes has never been this seamless.”',
                name: 'Ananya Sharma',
                role: 'Procurement Lead, Apex Industrial',
              },
              {
                quote: '“Our team eliminated manual spreadsheets completely. Billing, inventory, and dispatch are finally unified.”',
                name: 'Vikram Patel',
                role: 'Founder, Patel Tooling & Dies',
              },
            ].map((item) => (
              <article key={item.name} className="p-7 flex flex-col justify-between">
                <div>
                  <div className="font-mono-tabular text-xs text-[#9A7835] font-semibold mb-4">★★★★★ 5.0</div>
                  <blockquote className="font-display text-base font-medium text-[#141517] leading-relaxed mb-6">
                    {item.quote}
                  </blockquote>
                </div>
                <div className="pt-4 border-t border-[#ECEAE2]">
                  <div className="font-display font-bold text-sm text-[#141517]">{item.name}</div>
                  <div className="text-xs text-[#52565E]">{item.role}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 6. FINAL CTA (Transparent over Full-Page Looping Video) ─────── */}
      <section id="final-cta" data-nav-theme="dark" className="relative z-10 bg-[#121315]/55 text-[#F2F1EC] py-16 lg:py-24 overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-[#121315]/80 via-[#121315]/55 to-[#121315]/35" />
          <div className="absolute inset-0 bg-engineering-grid-dark opacity-60" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="border border-[#2A2D33] bg-[#0D0E10]/90 p-8 sm:p-12 rounded-[4px] corner-tick">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8">
                <h2 className="font-display font-bold text-3xl sm:text-4xl !text-[#F2F1EC] leading-[1.1] mb-3">
                  Ready to Modernize <span className="text-[#C9A255]">Your Workshop?</span>
                </h2>
                <p className="text-[#A8ADB7] text-base max-w-xl">
                  Join MistryGems today to streamline jobs, GST quotations, inventory, and industry orders.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="mg-cta-solid w-full py-3.5 px-6 font-semibold text-sm rounded-[4px] transition-transform hover:scale-[1.01]"
                >
                  Get Started Now →
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-3.5 px-6 border border-[#2A2D33] hover:border-[#B89347] text-[#F2F1EC] font-medium text-sm rounded-[4px] transition-colors"
                >
                  Sign In
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6.5 MEET THE FOUNDERS (Asymmetric 1 Large + 3 Co-Founders) ─── */}
      <section id="founders" data-nav-theme="dark" className="relative z-10 bg-[#121315]/70 backdrop-blur-sm py-16 lg:py-20 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="text-center mb-12">
            <span className="inline-block rounded-full border border-white/20 bg-white/5 px-4 py-1 font-mono-tabular text-xs uppercase tracking-[0.16em]">
              Founders
            </span>
            <h2 className="mt-3 font-display font-bold text-3xl sm:text-4xl lg:text-5xl">
              Meet the Founders
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Larger Founder Card (Clickable → LinkedIn) */}
            <div className="lg:col-span-5">
              <a
                href="https://www.linkedin.com/in/sriprathip-srinivasan?utm_source=share_via&utm_content=profile&utm_medium=member_android"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Founder LinkedIn Profile"
                className="group relative block aspect-[0.95] overflow-hidden rounded-[22px] border border-white/20 bg-[#0D0E10] shadow-2xl transition-all duration-300 hover:border-[#99D6F2]/70 hover:-translate-y-1 cursor-pointer"
              >
                <img
                  src="/founders/founder.jpg"
                  alt="Founder — Mistry Gems"
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                <div className="absolute left-6 bottom-5 right-6 flex items-end justify-between">
                  <div>
                    <div className="font-display text-xl font-bold">Founder</div>
                    <div className="text-xs opacity-80 mt-0.5">Mistry Gems</div>
                  </div>
                  <span className="rounded-full border border-white/25 bg-black/50 px-3 py-1 font-mono-tabular text-[10px] uppercase tracking-wider">
                    LinkedIn ↗
                  </span>
                </div>
              </a>
            </div>

            {/* Right: 3 Equal Co-Founder Cards Vertically Centered */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              {[
                {
                  src: '/founders/cofounder1.jpg',
                  label: 'Co-Founder',
                  linkedin: 'https://www.linkedin.com/in/sanjay-k-47a32b328?utm_source=share_via&utm_content=profile&utm_medium=member_android',
                },
                {
                  src: '/founders/cofounder2.jpg',
                  label: 'Co-Founder',
                  linkedin: 'https://www.linkedin.com/in/sai-siddharth-nanda-gopal-n20061005?utm_source=share_via&utm_content=profile&utm_medium=member_android',
                },
                {
                  src: '/founders/cofounder3.jpg',
                  label: 'Co-Founder',
                  linkedin: 'https://www.linkedin.com/in/ravi-sankar-431a2a351?utm_source=share_via&utm_content=profile&utm_medium=member_android',
                },
              ].map((person, idx) => {
                const cardInner = (
                  <>
                    <img
                      src={person.src}
                      alt={`${person.label} ${idx + 1} — Mistry Gems`}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                    <div className="absolute left-4 bottom-4 right-4 flex items-end justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold">{person.label}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">Mistry Gems</div>
                      </div>
                      {person.linkedin && (
                        <span className="rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 font-mono-tabular text-[9px] uppercase tracking-wider">
                          LinkedIn ↗
                        </span>
                      )}
                    </div>
                  </>
                )

                return person.linkedin ? (
                  <a
                    key={idx}
                    href={person.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${person.label} LinkedIn Profile`}
                    className="group relative block aspect-[0.95] overflow-hidden rounded-[20px] border border-white/15 bg-[#0D0E10] shadow-xl transition-all duration-300 hover:border-[#FFB58A]/80 hover:-translate-y-1 cursor-pointer"
                  >
                    {cardInner}
                  </a>
                ) : (
                  <div
                    key={idx}
                    className="group relative aspect-[0.95] overflow-hidden rounded-[20px] border border-white/15 bg-[#0D0E10] shadow-xl transition-all duration-300 hover:border-[#FFB58A]/80 hover:-translate-y-1"
                  >
                    {cardInner}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 7. COMPACT FOOTER ───────────────────────────────────────────── */}
      <footer className="relative z-10 bg-[#0D0E10]/88 backdrop-blur-sm text-[#989DA6] border-t border-[#1C1E22] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 text-[#F2F1EC] mb-2">
              <div className="w-7 h-7 border border-[#B89347]/85 bg-[#121315] flex items-center justify-center rounded-[3px] p-1">
                <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
              </div>
              <span className="font-display font-bold text-base">
                Mistry <span className="text-[#C9A255]">Gems</span>
              </span>
            </div>
            <p className="text-xs text-[#989DA6] max-w-md leading-relaxed">
              Agni College of Technology, Vels College Road, Thalambur, Navalur, Near Old Mahabalipuram Road, Chennai 600130
            </p>
          </div>

          <div className="text-xs font-mono-tabular text-[#989DA6] md:text-right">
            <div>@2026 MistryGems (www.mistrygems.in). All rights reserved.</div>
            <div className="text-[#787D87] mt-1">CONNECTING INDUSTRIES WITH MANUFACTURING MSMEs</div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
