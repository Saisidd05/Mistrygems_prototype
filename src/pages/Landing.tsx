import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type NavTheme = 'transparent' | 'light' | 'dark'
type DashboardTab = 'jobs' | 'quotes' | 'workforce'
type JobViewMode = 'kanban' | 'table'
type GstRegime = 'intra' | 'inter'

const workflowStages = [
  {
    code: 'STAGE 01 / CUSTOMER REQUEST',
    title: 'Customer Request & Engineering Drawing Intake',
    desc: 'Industrial buyers submit component drawings, material specifications, batch quantities, and delivery deadlines directly through MistryGems—or your team logs an incoming phone/email RFQ in seconds.',
    record: 'RFQ Dossier #RFQ-2026-312 + CAD/PDF Blueprint',
    role: 'Buyer Procurement / Workshop Estimator',
    badge: 'RFQ LOGGED',
    artifacts: [
      ['BUYER ENTITY', 'Apex Industrial, Pune'],
      ['COMPONENT', 'EN8 Step Drive Shaft (Ø45 × 320mm)'],
      ['BATCH QUANTITY', '120 Units (Required in 14 Days)'],
      ['TOLERANCE SPEC', '±0.02 mm • Surface Finish Ra 1.6'],
    ],
  },
  {
    code: 'STAGE 02 / CREATE JOB',
    title: 'Create Digital Job Card & Assign Machine Bay',
    desc: 'Convert customer requirements into a structured shop-floor job card. Allocate raw bar stock, define turning/milling operations, and assign the batch to a specific lathe or CNC turning center.',
    record: 'Shop-Floor Job Card #ORD-2026-104',
    role: 'Workshop Owner / Floor Supervisor',
    badge: 'JOB CREATED',
    artifacts: [
      ['ORDER ID', 'ORD-2026-104 (Priority: High)'],
      ['ASSIGNED BAY', 'HMT Heavy Center Lathe #02'],
      ['RAW STOCK ISSUED', '180 kg EN8 Bright Bar (Heat #409B)'],
      ['OPERATIONS', '1. Facing → 2. Step Turn → 3. Threading'],
    ],
  },
  {
    code: 'STAGE 03 / GST QUOTATION',
    title: 'Generate Itemized GST Quotation & Tax Split',
    desc: 'Calculate material weight, lathe cycle hours, and tooling costs automatically. Issue a branded GST quotation with HSN codes and CGST/SGST or IGST tax splits ready for instant approval.',
    record: 'GST Quotation #QT-26-0891 (18% GST)',
    role: 'Workshop Commercial Desk',
    badge: 'GST VERIFIED',
    artifacts: [
      ['QUOTATION NO.', 'QT-26-0891 (Turnaround: 15 Mins)'],
      ['HSN CODE', '8483 — Transmission Shafts & Cranks'],
      ['TAXABLE VALUE', '₹60,000.00 (₹500.00 / unit)'],
      ['TOTAL WITH GST', '₹70,800.00 (CGST 9% + SGST 9%)'],
    ],
  },
  {
    code: 'STAGE 04 / WORK IN PROGRESS',
    title: 'Work In Progress — Live Turning & Floor Telemetry',
    desc: 'Operators update completed piece counts and shift progress on the floor. Both workshop management and the customer see real-time completion percentages without interrupting machinists.',
    record: 'Live Shift Telemetry • 86 / 120 Units Turned',
    role: 'Lathe / CNC Machine Operator',
    badge: 'IN PROGRESS',
    artifacts: [
      ['CURRENT OPERATION', 'Finish Step Turning (Pass 2 of 2)'],
      ['COMPLETED PIECES', '86 / 120 Nos (72% Complete)'],
      ['SCRAP / REJECTION', '0 Units (100% Yield)'],
      ['EST. COMPLETION', 'Tomorrow, 14:00 IST'],
    ],
  },
  {
    code: 'STAGE 05 / QUALITY CHECK',
    title: 'Quality Check & Micrometer Tolerance Sign-Off',
    desc: 'Before any batch leaves the workshop, inspectors record bore-gauge, vernier, and micrometer measurements against drawing tolerances and attach digital QC sign-off reports.',
    record: 'QC Inspection Report #QC-104-PASS',
    role: 'Quality Control Inspector',
    badge: 'QC PASSED',
    artifacts: [
      ['INSTRUMENTS USED', 'Digital Micrometer (0–50mm) & Bore Gauge'],
      ['MEASURED OD', 'Ø44.99 mm (Within ±0.02 mm Limit)'],
      ['INSPECTED LOT', '120 / 120 Pieces Checked'],
      ['QC CLEARANCE', 'Approved for Packing & Dispatch'],
    ],
  },
  {
    code: 'STAGE 06 / DISPATCH & INVOICE',
    title: 'Dispatch Challan & GST Tax Invoice Generation',
    desc: 'Generate the final GST tax invoice and delivery challan directly from the completed job card—updating your revenue ledger and notifying the customer immediately.',
    record: 'GST Tax Invoice #INV-26/0419 + Challan',
    role: 'Dispatch & Billing Desk',
    badge: 'DISPATCHED',
    artifacts: [
      ['TAX INVOICE NO.', 'INV-26/0419 (GST Compliant)'],
      ['PACKAGING & WEIGHT', '2 Wooden Crates • Net 168 kg'],
      ['CUSTOMER ALERT', 'Instant Notification Sent to Buyer'],
      ['PAYMENT LEDGER', 'Posted to Receivables (₹70,800.00)'],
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
  const [jobViewMode, setJobViewMode] = useState<JobViewMode>('kanban')
  const [gstRegime, setGstRegime] = useState<GstRegime>('intra')
  const [workflowIdx, setWorkflowIdx] = useState(0)
  const [activeFeatureId, setActiveFeatureId] = useState('feature-job-mgmt')

  const heroImgRef = useRef<HTMLImageElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY
      if (heroImgRef.current && scrollY < window.innerHeight * 1.2) {
        heroImgRef.current.style.transform = `translate3d(0, ${scrollY * 0.22}px, 0) scale(1.05)`
      }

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

    const featureObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id')
            if (id) setActiveFeatureId(id)
          }
        })
      },
      { rootMargin: '-25% 0px -45% 0px' }
    )

    root.querySelectorAll('.feature-dossier').forEach((el) => featureObserver.observe(el))

    return () => {
      revealObserver.disconnect()
      featureObserver.disconnect()
    }
  }, [])

  const activeStage = workflowStages[workflowIdx]
  const stepWorkflow = (delta: number) => {
    setWorkflowIdx((prev) => (prev + delta + workflowStages.length) % workflowStages.length)
  }

  const navBarClasses =
    navTheme === 'transparent'
      ? 'bg-[#121315]/75 backdrop-blur-md border-b border-white/10 text-[#F2F1EC]'
      : navTheme === 'dark'
      ? 'bg-[#121315]/95 backdrop-blur-md border-b border-[#26292E] text-[#F2F1EC]'
      : 'bg-[#F6F5F0]/95 backdrop-blur-md border-b border-[#DCDAD3] text-[#141517]'

  return (
    <div
      ref={rootRef}
      className="mg-editorial-landing min-h-screen bg-[#121315] text-[#141517] antialiased selection:bg-[#B89347] selection:text-white"
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap');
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
          transform: translateY(16px);
          transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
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
          border-top: 1.5px solid #B89347;
          border-left: 1.5px solid #B89347;
          pointer-events: none;
        }
      `}</style>

      {/* =====================================================================
          STICKY ADAPTIVE NAVIGATION BAR
      ===================================================================== */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${navBarClasses}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Brand Identity */}
          <a href="#hero" className="flex items-center gap-3 group focus:outline-none">
            <div className="w-9 h-9 border border-[#B89347]/85 bg-[#121315] flex items-center justify-center rounded-[3px] p-1 transition-colors group-hover:border-[#C9A255]">
              <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg tracking-tight leading-none">
                Mistry <span className="text-[#B89347]">Gems</span>
              </span>
              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] opacity-65 mt-1">
                MSME Manufacturing OS
              </span>
            </div>
          </a>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#command-center" className="hover:text-[#B89347] transition-colors">Command Center</a>
            <a href="#features" className="hover:text-[#B89347] transition-colors">Features</a>
            <a href="#workflow" className="hover:text-[#B89347] transition-colors">Workflow</a>
            <a href="#testimonials" className="hover:text-[#B89347] transition-colors">Testimonials</a>
          </nav>

          {/* Right Actions */}
          <div className="hidden sm:flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-sm font-medium opacity-90 hover:opacity-100 hover:text-[#B89347] transition-colors"
            >
              Log In to Workspace
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="px-4 py-2.5 bg-[#B89347] hover:bg-[#C9A255] text-[#0D0E10] font-semibold text-sm rounded-[4px] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Get Started Free</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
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

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#121315] text-[#F2F1EC] border-t border-[#2A2D33] px-4 pt-4 pb-6 space-y-3">
            {[
              ['#command-center', '01. Command Center'],
              ['#features', '02. Features'],
              ['#capabilities', '03. Operational Intelligence'],
              ['#workflow', '04. Workflow'],
              ['#testimonials', '05. Testimonials'],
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
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-2.5 text-center text-sm border border-[#2A2D33] rounded-[4px]"
              >
                Log In to Workspace
              </button>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="w-full py-2.5 text-center text-sm font-semibold bg-[#B89347] text-[#0D0E10] rounded-[4px]"
              >
                Get Started Free →
              </button>
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          SECTION 1: HERO — Full-Width Realistic Lathe Machine Background + Parallax
      ===================================================================== */}
      <section
        id="hero"
        data-nav-theme="transparent"
        className="relative min-h-[94vh] lg:min-h-screen bg-[#121315] text-[#F2F1EC] flex flex-col justify-between overflow-hidden pt-24"
      >
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            ref={heroImgRef}
            src="https://images.unsplash.com/photo-1565043589221-1a6fd9ae45c7?auto=format&fit=crop&w=2200&q=85"
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=2200&q=80'
            }}
            alt="Precision industrial metal lathe chuck machining steel component"
            className="w-full h-[115%] object-cover object-center opacity-50 scale-105 will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121315] via-[#121315]/90 to-[#121315]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121315] via-transparent to-[#121315]/65" />
          <div className="absolute inset-0 bg-engineering-grid-dark opacity-70" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full my-auto py-12 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-3 px-3.5 py-1.5 border border-[#2A2D33] bg-[#121315]/90 rounded-[3px] mb-7">
              <span className="w-2 h-2 bg-[#B89347] inline-block" />
              <span className="font-mono-tabular text-xs uppercase tracking-[0.14em] text-[#C9A255]">
                Connecting Industries with Manufacturing MSMEs
              </span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[64px] !text-[#F2F1EC] leading-[1.06] tracking-[-0.03em] mb-6">
              Smart Workshop <span className="text-[#C9A255]">Command Center</span>
            </h1>

            <p className="text-base sm:text-lg lg:text-xl text-[#A8ADB7] leading-relaxed max-w-2xl mb-10 font-normal">
              Discover manufacturing partners, simplify GST quotations, manage production jobs, and build stronger industrial relationships through MistryGems.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="px-7 py-4 bg-[#B89347] hover:bg-[#C9A255] text-[#0D0E10] font-semibold text-sm sm:text-base rounded-[4px] transition-colors inline-flex items-center justify-center gap-2.5"
              >
                <span>Get Started Free</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="square" strokeWidth="2" d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-7 py-4 border border-[#2A2D33] hover:border-[#B89347]/70 bg-[#121315]/85 text-[#F2F1EC] font-medium text-sm sm:text-base rounded-[4px] transition-colors inline-flex items-center justify-center gap-2.5"
              >
                <span>Log In to Workspace</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Impact Strip */}
        <div className="relative z-10 border-t border-white/15 bg-[#0D0E10]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              <div className="py-5 sm:py-6 lg:pr-8 flex flex-col">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#C9A255]">3.5x</span>
                <span className="text-xs sm:text-sm text-[#C8CCD4] mt-1">Faster Job Processing</span>
              </div>
              <div className="py-5 sm:py-6 lg:px-8 flex flex-col">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F2F1EC]">80%</span>
                <span className="text-xs sm:text-sm text-[#C8CCD4] mt-1">Less Manual Work</span>
              </div>
              <div className="py-5 sm:py-6 lg:px-8 flex flex-col">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F2F1EC]">100%</span>
                <span className="text-xs sm:text-sm text-[#C8CCD4] mt-1">Workflow Visibility</span>
              </div>
              <div className="py-5 sm:py-6 lg:pl-8 flex flex-col">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#C9A255]">45%</span>
                <span className="text-xs sm:text-sm text-[#C8CCD4] mt-1">Productivity Boost</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: WORKSHOP COMMAND CENTER (Live Preview Console)
      ===================================================================== */}
      <section
        id="command-center"
        data-nav-theme="light"
        className="bg-[#F6F5F0] text-[#141517] py-20 lg:py-28 border-b border-[#DCDAD3]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between pb-10 mb-12 border-b border-[#DCDAD3] gap-6">
            <div>
              <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-3">
                01 / WORKSHOP COMMAND CENTER
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] !text-[#141517] leading-[1.12] max-w-2xl">
                Real-time shop-floor visibility from raw material intake to final dispatch.
              </h2>
            </div>
            <p className="text-[#52565E] text-base max-w-md leading-relaxed">
              Inspect live orders, monthly GST turnover, active lathe &amp; CNC operators, and delivery accuracy inside one structured workshop console.
            </p>
          </div>

          <div className="bg-white border border-[#DCDAD3] rounded-[4px] overflow-hidden">
            {/* Console Header */}
            <div className="bg-[#FAF9F6] border-b border-[#DCDAD3] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#141517]/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#141517]/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B89347]" />
                </div>
                <span className="h-4 w-[1px] bg-[#DCDAD3]" />
                <span className="font-mono-tabular text-xs text-[#141517] font-medium">
                  mistrygems.app/dashboard
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] px-2 py-0.5 bg-amber-50 border border-[#B89347]/40 text-[#9A7835] rounded-[2px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89347]" />
                  Live Preview
                </span>
              </div>

              <div className="flex items-center bg-[#F6F5F0] p-1 rounded-[3px] border border-[#DCDAD3] text-xs font-medium">
                {[
                  { key: 'jobs' as const, label: 'Active Jobs (12)' },
                  { key: 'quotes' as const, label: 'GST Quotations' },
                  { key: 'workforce' as const, label: 'Dispatch & Workforce (6)' },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setDashboardTab(t.key)}
                    className={`px-3 py-1.5 rounded-[2px] transition-colors ${
                      dashboardTab === t.key
                        ? 'bg-[#121315] text-white'
                        : 'text-[#2E3137] hover:text-[#141517]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#DCDAD3] divide-y lg:divide-y-0 lg:divide-x divide-[#DCDAD3] bg-white">
              <div className="p-5 sm:p-6">
                <div className="text-xs uppercase tracking-wider text-[#52565E] font-medium mb-2">Active Jobs</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#141517]">12 Orders</span>
                  <span className="font-mono-tabular text-[11px] text-[#2E3137] bg-[#F6F5F0] border border-[#DCDAD3] px-2 py-0.5 rounded-[2px]">8 Lathe • 4 CNC</span>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <div className="text-xs uppercase tracking-wider text-[#52565E] font-medium mb-2">Monthly Revenue</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#141517]">₹4,65,000</span>
                  <span className="font-mono-tabular text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-[2px]">+18.4% MoM</span>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <div className="text-xs uppercase tracking-wider text-[#52565E] font-medium mb-2">Workforce Active</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#141517]">6 Staff</span>
                  <span className="font-mono-tabular text-[11px] text-[#9A7835] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-[2px]">Shift A Active</span>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <div className="text-xs uppercase tracking-wider text-[#52565E] font-medium mb-2">Delivery Rate</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#141517]">98.4%</span>
                  <span className="font-mono-tabular text-[11px] text-[#52565E]">On-Time SLA</span>
                </div>
              </div>
            </div>

            {/* Tab 1: Active Floor Jobs */}
            {dashboardTab === 'jobs' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#DCDAD3] text-[11px] font-mono-tabular uppercase tracking-wider text-[#52565E]">
                      <th className="py-3.5 px-6">Order ID</th>
                      <th className="py-3.5 px-6">Component &amp; Alloy</th>
                      <th className="py-3.5 px-6">Assigned Bay</th>
                      <th className="py-3.5 px-6">Client</th>
                      <th className="py-3.5 px-6">Batch &amp; Tolerance</th>
                      <th className="py-3.5 px-6">Production Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2] text-sm">
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium text-[#141517]">ORD-2026-104</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">EN8 Drive Shaft — Step Turning</div>
                        <div className="text-xs text-[#52565E]">Drawing Rev C • Heat #409B</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">HMT Heavy Lathe #02</td>
                      <td className="py-4 px-6 text-[#2E3137]">Apex Industrial, Pune</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">120 pcs • ±0.02 mm</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium bg-amber-50 text-[#9A7835] border border-[#B89347]/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B89347]" />
                          Work In Progress (72%)
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium text-[#141517]">ORD-2026-107</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">SS304 Hydraulic Valve Flange</div>
                        <div className="text-xs text-[#52565E]">Bore &amp; Face Finishing</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">CNC Turning Center #01</td>
                      <td className="py-4 px-6 text-[#2E3137]">Vanguard Fluidics Ltd</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">60 pcs • ±0.01 mm</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium bg-sky-50 text-sky-800 border border-sky-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
                          Quality Check
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium text-[#141517]">ORD-2026-109</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">Phosphor Bronze Bushing Sleeve</div>
                        <div className="text-xs text-[#52565E]">Internal Threading &amp; Grooving</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">Center Lathe #04</td>
                      <td className="py-4 px-6 text-[#2E3137]">Patel Tooling &amp; Dies</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">250 pcs • ±0.03 mm</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Dispatch &amp; Invoice Ready
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium text-[#141517]">ORD-2026-112</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">EN24 Hardened Pinion Blank</div>
                        <div className="text-xs text-[#52565E]">Rough Turning + OD Grinding</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">CNC Turning Center #02</td>
                      <td className="py-4 px-6 text-[#2E3137]">Precision CNC Works</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#2E3137]">85 pcs • ±0.015 mm</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium bg-[#F6F5F0] text-[#2E3137] border border-[#DCDAD3]">
                          GST Quotation Approved
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 2: GST Quotations */}
            {dashboardTab === 'quotes' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#DCDAD3] text-[11px] font-mono-tabular uppercase tracking-wider text-[#52565E]">
                      <th className="py-3.5 px-6">Quote No.</th>
                      <th className="py-3.5 px-6">Client &amp; GSTIN</th>
                      <th className="py-3.5 px-6">HSN Code</th>
                      <th className="py-3.5 px-6">Taxable Value</th>
                      <th className="py-3.5 px-6">GST Calculation (18%)</th>
                      <th className="py-3.5 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2] text-sm">
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium">QT-26-0891</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">Apex Industrial Equipment</div>
                        <div className="font-mono-tabular text-xs text-[#52565E]">27AAACA8492M1Z5</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">8483</td>
                      <td className="py-4 px-6 font-mono-tabular">₹1,45,000.00</td>
                      <td className="py-4 px-6 font-mono-tabular text-[#52565E]">₹26,100.00 (CGST 9% + SGST 9%)</td>
                      <td className="py-4 px-6"><span className="px-2.5 py-1 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-[2px]">Converted to Job</span></td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-mono-tabular font-medium">QT-26-0894</td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#141517]">Kaveri Hydraulics, Coimbatore</div>
                        <div className="font-mono-tabular text-xs text-[#52565E]">33AADCK9102L1Z8</div>
                      </td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">7307</td>
                      <td className="py-4 px-6 font-mono-tabular">₹92,000.00</td>
                      <td className="py-4 px-6 font-mono-tabular text-[#52565E]">₹16,560.00 (IGST 18%)</td>
                      <td className="py-4 px-6"><span className="px-2.5 py-1 text-xs font-medium bg-amber-50 text-[#9A7835] border border-[#B89347]/30 rounded-[2px]">Sent to Buyer</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 3: Dispatch & Workforce */}
            {dashboardTab === 'workforce' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#DCDAD3] text-[11px] font-mono-tabular uppercase tracking-wider text-[#52565E]">
                      <th className="py-3.5 px-6">Operator / Staff</th>
                      <th className="py-3.5 px-6">Role &amp; Specialization</th>
                      <th className="py-3.5 px-6">Assigned Machine</th>
                      <th className="py-3.5 px-6">Active Order</th>
                      <th className="py-3.5 px-6">Shift Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE2] text-sm">
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-medium text-[#141517]">Rameshwar Jadhav</td>
                      <td className="py-4 px-6 text-[#2E3137]">Senior Center Lathe Machinist</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">HMT Heavy Lathe #02</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">ORD-2026-104</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-emerald-700">42 / 45 pcs (93.3%)</td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-medium text-[#141517]">Karthik Subramanian</td>
                      <td className="py-4 px-6 text-[#2E3137]">CNC Turning Programmer &amp; Setter</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">CNC Turning Center #01</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">ORD-2026-107</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-emerald-700">60 / 60 pcs (QC Ready)</td>
                    </tr>
                    <tr className="hover:bg-[#FAF9F6]/70">
                      <td className="py-4 px-6 font-medium text-[#141517]">Mahesh Deshmukh</td>
                      <td className="py-4 px-6 text-[#2E3137]">QC Inspector &amp; Dispatch Lead</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">Metrology &amp; Packing Bay</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs">ORD-2026-109</td>
                      <td className="py-4 px-6 font-mono-tabular text-xs text-[#9A7835]">Challan #INV-26/0419</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: PLATFORM CAPABILITIES ('Everything to Run a Smart Workshop')
      ===================================================================== */}
      <section id="features" data-nav-theme="light" className="bg-white text-[#141517] py-20 lg:py-32 border-b border-[#DCDAD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Sticky Left Index */}
            <div className="lg:col-span-4 lg:sticky lg:top-28">
              <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-3">
                02 / PLATFORM CAPABILITIES
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl !text-[#141517] leading-[1.12] mb-5">
                Everything to Run a Smart Workshop
              </h2>
              <p className="text-[#52565E] text-base leading-relaxed mb-8">
                Purpose-built software modules designed around Indian machine shops—combining live shop-floor job boards, automated GST tax engines, and end-to-end production tracking.
              </p>

              <div className="border-l-2 border-[#ECEAE2] space-y-1">
                {[
                  ['feature-job-mgmt', '02.1', 'Job Management'],
                  ['feature-gst-quotes', '02.2', 'GST Quotations'],
                  ['feature-workflow-track', '02.3', 'Workflow Tracking'],
                ].map(([id, num, label]) => {
                  const active = activeFeatureId === id
                  return (
                    <a
                      key={id}
                      href={`#${id}`}
                      className={`block pl-4 py-2.5 border-l-2 -ml-[2px] text-sm transition-colors ${
                        active
                          ? 'border-[#B89347] text-[#141517] font-semibold'
                          : 'border-transparent text-[#52565E] hover:text-[#141517] font-medium'
                      }`}
                    >
                      <span className={`font-mono-tabular text-xs mr-2 ${active ? 'text-[#9A7835]' : 'text-[#787D87]'}`}>{num}</span>
                      {label}
                    </a>
                  )
                })}
              </div>

              {/* Authentic Mistry Gems GST Quotation Bill Preview */}
              <div className="mt-8 border border-[#DCDAD3] bg-[#FAF9F6] rounded-[4px] overflow-hidden shadow-sm">
                <div className="bg-[#121315] text-[#F2F1EC] px-4 py-3 flex items-center justify-between border-b border-[#B89347]/40">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-[2px] bg-[#1C1E22] border border-[#B89347]/60 p-0.5 flex items-center justify-center">
                      <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <div className="font-display text-xs font-bold leading-none">
                        Mistry <span className="text-[#C9A255]">Gems</span>
                      </div>
                      <div className="font-mono-tabular text-[9px] text-[#989DA6] mt-0.5">GST QUOTATION BILL</div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[10px] px-2 py-0.5 bg-[#B89347]/20 text-[#C9A255] border border-[#B89347]/40 rounded-[2px]">
                    QT-26-0891
                  </span>
                </div>

                <div className="p-4 space-y-3 font-mono-tabular text-[11px] text-[#2E3137]">
                  <div className="flex justify-between gap-2 pb-2.5 border-b border-[#DCDAD3]">
                    <div>
                      <div className="text-[9px] uppercase text-[#787D87]">Bill To</div>
                      <div className="font-sans font-semibold text-xs text-[#141517]">Apex Industrial, Pune</div>
                      <div className="text-[10px] text-[#52565E]">GSTIN: 27AAACA8492M1Z5</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] uppercase text-[#787D87]">Date</div>
                      <div className="text-[#141517] font-medium">15 Dec 2026</div>
                      <div className="text-[10px] text-[#9A7835]">HSN: 8483</div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] uppercase text-[#787D87] pb-1 border-b border-[#ECEAE2]">
                      <span>Particulars</span>
                      <span>Amount</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="truncate">EN8 Bright Bar (180 kg)</span>
                      <span className="text-[#141517] font-medium">₹20,700</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="truncate">CNC / Lathe Turning (48h)</span>
                      <span className="text-[#141517] font-medium">₹31,200</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="truncate">Threading &amp; Micrometer QC</span>
                      <span className="text-[#141517] font-medium">₹8,100</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#DCDAD3] space-y-1">
                    <div className="flex justify-between text-[#52565E]">
                      <span>Taxable Subtotal</span>
                      <span className="text-[#141517]">₹60,000.00</span>
                    </div>
                    <div className="flex justify-between text-[#52565E]">
                      <span>{gstRegime === 'intra' ? 'CGST 9% + SGST 9%' : 'IGST 18%'}</span>
                      <span>₹10,800.00</span>
                    </div>
                    <div className="pt-2 mt-1 border-t border-[#141517] flex justify-between text-xs font-bold text-[#141517]">
                      <span>GRAND TOTAL</span>
                      <span className="text-[#9A7835]">₹70,800.00</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-dashed border-[#DCDAD3] flex items-center justify-between text-[9px] text-[#787D87]">
                    <span>Valid for 15 Days</span>
                    <span className="text-emerald-700 font-semibold">✓ GST VERIFIED</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Scrolling Engineering Dossiers */}
            <div className="lg:col-span-8 space-y-16 lg:space-y-24">
              {/* Module 1: Job Management */}
              <article id="feature-job-mgmt" className="feature-dossier reveal-section border border-[#DCDAD3] bg-[#FAF9F6] rounded-[4px] p-6 sm:p-10 corner-tick">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-6 border-b border-[#DCDAD3]">
                  <div>
                    <span className="font-mono-tabular text-xs uppercase tracking-widest text-[#9A7835] font-semibold">MODULE 02.1 — ORDER EXECUTION</span>
                    <h3 className="font-display font-bold text-2xl sm:text-3xl !text-[#141517] mt-2">Job Management</h3>
                  </div>
                  <div className="flex items-center bg-white p-1 rounded-[3px] border border-[#DCDAD3] text-xs font-mono-tabular">
                    <button
                      type="button"
                      onClick={() => setJobViewMode('kanban')}
                      className={`px-3 py-1.5 rounded-[2px] transition-colors ${jobViewMode === 'kanban' ? 'bg-[#121315] text-white' : 'text-[#2E3137]'}`}
                    >
                      Kanban Board
                    </button>
                    <button
                      type="button"
                      onClick={() => setJobViewMode('table')}
                      className={`px-3 py-1.5 rounded-[2px] transition-colors ${jobViewMode === 'table' ? 'bg-[#121315] text-white' : 'text-[#2E3137]'}`}
                    >
                      Live Table
                    </button>
                  </div>
                </div>

                <p className="text-[#52565E] text-base leading-relaxed mb-8">
                  Live tables &amp; Kanban boards for manufacturing orders. Assign raw bar stock, attach engineering drawings, allocate specific lathe or CNC bays, and move batches across production columns without manual paperwork.
                </p>

                {jobViewMode === 'kanban' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-[#DCDAD3] p-4 rounded-[3px]">
                      <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#52565E] pb-2.5 mb-3 border-b border-[#ECEAE2]">
                        <span>QUEUED / SETUP</span>
                        <span className="font-semibold text-[#141517]">04</span>
                      </div>
                      <div className="p-3 bg-[#FAF9F6] border border-[#ECEAE2] rounded-[2px]">
                        <div className="font-mono-tabular text-[11px] text-[#9A7835] font-semibold">ORD-112 • EN24</div>
                        <div className="text-xs font-medium text-[#141517] mt-0.5">Hardened Pinion Blank</div>
                        <div className="font-mono-tabular text-[11px] text-[#52565E] mt-1.5">85 pcs • CNC #02</div>
                      </div>
                    </div>
                    <div className="bg-white border border-[#B89347]/50 p-4 rounded-[3px]">
                      <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#9A7835] font-semibold pb-2.5 mb-3 border-b border-[#ECEAE2]">
                        <span>TURNING / WIP</span>
                        <span>05</span>
                      </div>
                      <div className="p-3 bg-amber-50/40 border border-[#B89347]/30 rounded-[2px]">
                        <div className="font-mono-tabular text-[11px] text-[#9A7835] font-semibold">ORD-104 • EN8</div>
                        <div className="text-xs font-medium text-[#141517] mt-0.5">Step Drive Shaft (±0.02mm)</div>
                        <div className="font-mono-tabular text-[11px] text-[#52565E] mt-1.5">120 pcs • HMT Lathe #02</div>
                      </div>
                    </div>
                    <div className="bg-white border border-[#DCDAD3] p-4 rounded-[3px]">
                      <div className="flex items-center justify-between font-mono-tabular text-[11px] text-emerald-700 font-semibold pb-2.5 mb-3 border-b border-[#ECEAE2]">
                        <span>QC &amp; DISPATCH</span>
                        <span>03</span>
                      </div>
                      <div className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-[2px]">
                        <div className="font-mono-tabular text-[11px] text-emerald-700 font-semibold">ORD-109 • BRONZE</div>
                        <div className="text-xs font-medium text-[#141517] mt-0.5">Bushing Sleeve Batch</div>
                        <div className="font-mono-tabular text-[11px] text-[#52565E] mt-1.5">250 pcs • Ready</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-[#DCDAD3] rounded-[3px] overflow-x-auto">
                    <table className="w-full text-left font-mono-tabular text-xs">
                      <thead className="bg-[#F6F5F0] border-b border-[#DCDAD3] text-[#52565E]">
                        <tr>
                          <th className="py-2.5 px-4">JOB ID</th>
                          <th className="py-2.5 px-4">PART / MATERIAL</th>
                          <th className="py-2.5 px-4">BAY</th>
                          <th className="py-2.5 px-4">STATUS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEAE2] text-[#2E3137]">
                        <tr>
                          <td className="py-2.5 px-4 font-semibold">ORD-104</td>
                          <td className="py-2.5 px-4">EN8 Drive Shaft (120 nos)</td>
                          <td className="py-2.5 px-4">HMT Lathe #02</td>
                          <td className="py-2.5 px-4 text-[#9A7835]">Turning (72%)</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold">ORD-107</td>
                          <td className="py-2.5 px-4">SS304 Valve Flange (60 nos)</td>
                          <td className="py-2.5 px-4">CNC #01</td>
                          <td className="py-2.5 px-4 text-sky-700">Quality Check</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold">ORD-109</td>
                          <td className="py-2.5 px-4">Bronze Bushing (250 nos)</td>
                          <td className="py-2.5 px-4">Lathe #04</td>
                          <td className="py-2.5 px-4 text-emerald-700">Dispatch Ready</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </article>

              {/* Module 2: GST Quotations */}
              <article id="feature-gst-quotes" className="feature-dossier reveal-section border border-[#DCDAD3] bg-[#FAF9F6] rounded-[4px] p-6 sm:p-10 corner-tick">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-6 mb-6 border-b border-[#DCDAD3]">
                  <div>
                    <span className="font-mono-tabular text-xs uppercase tracking-widest text-[#9A7835] font-semibold">MODULE 02.2 — AUTOMATED TAX ENGINE</span>
                    <h3 className="font-display font-bold text-2xl sm:text-3xl !text-[#141517] mt-2">GST Quotations</h3>
                  </div>
                  <span className="font-mono-tabular text-xs px-2.5 py-1 bg-white border border-[#DCDAD3] text-[#2E3137] rounded-[2px]">HSN 8483 • 18% GST</span>
                </div>

                <p className="text-[#52565E] text-base leading-relaxed mb-8">
                  Precise quotations with automated tax calculation. Itemize raw material weight, lathe/CNC machine hours, and tooling costs—automatically computing CGST + SGST or IGST splits and exporting GST-compliant PDF quotes in seconds.
                </p>

                <div className="bg-white border border-[#DCDAD3] rounded-[3px] p-5 font-mono-tabular text-xs">
                  <div className="flex flex-wrap justify-between items-center gap-3 pb-3.5 mb-4 border-b border-[#ECEAE2]">
                    <span className="text-[#141517] font-semibold">LIVE ESTIMATE — QT-26-0891</span>
                    <div className="flex items-center gap-2">
                      <label htmlFor="gst-type-select" className="text-[#52565E]">Tax Regime:</label>
                      <select
                        id="gst-type-select"
                        value={gstRegime}
                        onChange={(e) => setGstRegime(e.target.value as GstRegime)}
                        className="border border-[#DCDAD3] rounded-[2px] px-2 py-1 bg-[#FAF9F6] text-[#141517] focus:outline-none focus:border-[#B89347]"
                      >
                        <option value="intra">Intra-State (CGST 9% + SGST 9%)</option>
                        <option value="inter">Inter-State (IGST 18%)</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2.5 text-[#2E3137]">
                    <div className="flex justify-between">
                      <span>01. Raw Stock (EN8 Bright Bar • 180 kg @ ₹115/kg)</span>
                      <span className="font-medium text-[#141517]">₹20,700.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>02. Precision Lathe &amp; CNC Turning (48 Hrs @ ₹650/hr)</span>
                      <span className="font-medium text-[#141517]">₹31,200.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>03. Threading, Surface Finishing &amp; Micrometer QC</span>
                      <span className="font-medium text-[#141517]">₹8,100.00</span>
                    </div>
                    <div className="pt-2.5 border-t border-[#ECEAE2] flex justify-between text-[#52565E]">
                      <span>Taxable Subtotal</span>
                      <span className="font-semibold text-[#141517]">₹60,000.00</span>
                    </div>
                    <div className="flex justify-between text-[#52565E]">
                      <span>
                        {gstRegime === 'intra'
                          ? 'CGST (9%) ₹5,400.00 + SGST (9%) ₹5,400.00'
                          : 'IGST (18% Inter-State Supply)'}
                      </span>
                      <span>₹10,800.00</span>
                    </div>
                    <div className="pt-2.5 border-t border-[#141517] flex justify-between text-sm font-semibold text-[#141517]">
                      <span>Final Quoted Amount (Incl. GST)</span>
                      <span className="text-[#9A7835]">₹70,800.00</span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Module 3: Workflow Tracking */}
              <article id="feature-workflow-track" className="feature-dossier reveal-section border border-[#DCDAD3] bg-[#FAF9F6] rounded-[4px] p-6 sm:p-10 corner-tick">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-6 mb-6 border-b border-[#DCDAD3]">
                  <div>
                    <span className="font-mono-tabular text-xs uppercase tracking-widest text-[#9A7835] font-semibold">MODULE 02.3 — END-TO-END TRACEABILITY</span>
                    <h3 className="font-display font-bold text-2xl sm:text-3xl !text-[#141517] mt-2">Workflow Tracking</h3>
                  </div>
                  <span className="font-mono-tabular text-xs text-[#52565E]">RAW MATERIAL TO DISPATCH</span>
                </div>

                <p className="text-[#52565E] text-base leading-relaxed mb-8">
                  Monitor production from raw material to dispatch. Every turning pass, heat-treatment lot, dimensional inspection, and delivery challan is logged in sequence so your workshop and customers always share a single source of truth.
                </p>

                <div className="bg-white border border-[#DCDAD3] rounded-[3px] p-5">
                  <div className="flex items-center justify-between text-xs font-mono-tabular mb-3">
                    <span className="text-[#141517] font-semibold">ORDER #ORD-2026-104 — BATCH PROGRESS</span>
                    <span className="text-[#9A7835] font-semibold">86 / 120 UNITS TURNED (72%)</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 mb-3">
                    <div className="h-2.5 bg-[#121315] rounded-[1px]" />
                    <div className="h-2.5 bg-[#121315] rounded-[1px]" />
                    <div className="h-2.5 bg-[#121315] rounded-[1px]" />
                    <div className="h-2.5 bg-[#B89347] rounded-[1px]" />
                    <div className="h-2.5 bg-[#ECEAE2] rounded-[1px]" />
                    <div className="h-2.5 bg-[#ECEAE2] rounded-[1px]" />
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px] font-mono-tabular text-[#52565E]">
                    <span className="text-[#141517] font-medium">1. Request ✓</span>
                    <span className="text-[#141517] font-medium">2. Job Card ✓</span>
                    <span className="text-[#141517] font-medium">3. GST PO ✓</span>
                    <span className="text-[#9A7835] font-semibold">4. WIP Active</span>
                    <span>5. QC Check</span>
                    <span>6. Dispatch</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: OPERATIONAL INTELLIGENCE (2x2 Swiss Ledger)
      ===================================================================== */}
      <section id="capabilities" data-nav-theme="light" className="bg-[#F6F5F0] text-[#141517] py-20 lg:py-28 border-b border-[#DCDAD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="max-w-3xl mb-14">
            <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-3">
              03 / OPERATIONAL INTELLIGENCE
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] !text-[#141517] leading-[1.12] mb-4">
              Unified reporting, instant floor alerts, and verified MSME client ledgers.
            </h2>
            <p className="text-[#52565E] text-base sm:text-lg leading-relaxed">
              Eliminate scattered notebooks and manual spreadsheets with four tightly integrated operational modules built for growing manufacturing units.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-[#DCDAD3] bg-white divide-y md:divide-y-0 md:divide-x divide-[#DCDAD3]">
            {/* Q1 */}
            <div className="p-8 sm:p-10 flex flex-col justify-between border-b border-[#DCDAD3]">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-tabular text-xs text-[#9A7835] font-semibold">03.1 / REPORTS &amp; ANALYTICS</span>
                </div>
                <h3 className="font-display font-bold text-xl sm:text-2xl !text-[#141517] mb-3">Reports &amp; Analytics</h3>
                <p className="text-[#52565E] text-sm sm:text-base leading-relaxed mb-6">
                  Revenue trends and completed job velocity charts. Track monthly GST turnover, machine-bay utilization, and batch completion speed across every customer account.
                </p>
              </div>
              <div className="pt-4 border-t border-[#ECEAE2]">
                <div className="flex justify-between text-xs font-mono-tabular text-[#52565E] mb-2.5">
                  <span>MONTHLY REVENUE VELOCITY</span>
                  <span className="text-[#141517] font-semibold">₹4,65,000 (+18.4%)</span>
                </div>
                <div className="flex items-end gap-2 h-14">
                  <div className="flex-1 bg-[#ECEAE2] h-[44%]" />
                  <div className="flex-1 bg-[#ECEAE2] h-[56%]" />
                  <div className="flex-1 bg-[#ECEAE2] h-[62%]" />
                  <div className="flex-1 bg-[#DCDAD3] h-[74%]" />
                  <div className="flex-1 bg-[#1C1E22] h-[84%]" />
                  <div className="flex-1 bg-[#B89347] h-[98%]" />
                </div>
              </div>
            </div>

            {/* Q2 */}
            <div className="p-8 sm:p-10 flex flex-col justify-between border-b border-[#DCDAD3]">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-tabular text-xs text-[#9A7835] font-semibold">03.2 / NOTIFICATIONS</span>
                </div>
                <h3 className="font-display font-bold text-xl sm:text-2xl !text-[#141517] mb-3">Notifications</h3>
                <p className="text-[#52565E] text-sm sm:text-base leading-relaxed mb-6">
                  Instant alerts for status transitions &amp; quality checks. Keep supervisors, operators, and procurement buyers synchronized automatically whenever a batch clears inspection or dispatches.
                </p>
              </div>
              <div className="pt-4 border-t border-[#ECEAE2] space-y-2 font-mono-tabular text-xs">
                <div className="flex items-center justify-between bg-[#FAF9F6] px-3 py-2 border border-[#ECEAE2]">
                  <span className="text-[#2E3137]">✓ Quality Check Passed: ORD-2026-107</span>
                  <span className="text-[#787D87]">10:42 AM</span>
                </div>
                <div className="flex items-center justify-between bg-[#FAF9F6] px-3 py-2 border border-[#ECEAE2]">
                  <span className="text-[#2E3137]">→ GST Quotation Approved: Apex Industrial</span>
                  <span className="text-[#787D87]">09:15 AM</span>
                </div>
              </div>
            </div>

            {/* Q3 */}
            <div className="p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-tabular text-xs text-[#9A7835] font-semibold">03.3 / CUSTOMER DIRECTORY</span>
                </div>
                <h3 className="font-display font-bold text-xl sm:text-2xl !text-[#141517] mb-3">Customer Directory</h3>
                <p className="text-[#52565E] text-sm sm:text-base leading-relaxed mb-6">
                  Central directory of clients and order histories. Store verified GSTIN numbers, engineering drawing archives, repeat part pricing, and delivery addresses in one searchable industrial ledger.
                </p>
              </div>
              <div className="pt-4 border-t border-[#ECEAE2] flex items-center justify-between font-mono-tabular text-xs">
                <span className="text-[#52565E]">VERIFIED MSME &amp; OEM ACCOUNTS</span>
                <span className="text-[#141517] font-semibold">48 ACTIVE CLIENTS</span>
              </div>
            </div>

            {/* Q4 */}
            <div className="p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-tabular text-xs text-[#9A7835] font-semibold">03.4 / ORDERS &amp; PAYMENTS</span>
                </div>
                <h3 className="font-display font-bold text-xl sm:text-2xl !text-[#141517] mb-3">Orders &amp; Payments</h3>
                <p className="text-[#52565E] text-sm sm:text-base leading-relaxed mb-6">
                  End-to-end PO tracking, milestone advances, and GST invoice reconciliation. Know immediately which purchase orders are billed, partially paid, or due for settlement.
                </p>
              </div>
              <div className="pt-4 border-t border-[#ECEAE2] flex items-center justify-between font-mono-tabular text-xs">
                <span className="text-[#52565E]">INVOICE RECONCILIATION</span>
                <span className="text-emerald-700 font-semibold">100% GST MATCHED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: PRODUCTION WORKFLOW ('Step-by-Step Production')
      ===================================================================== */}
      <section id="workflow" data-nav-theme="dark" className="relative bg-[#121315] text-[#F2F1EC] py-20 lg:py-32 border-b border-[#1C1E22] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1537462715879-360eeb61a0ad?auto=format&fit=crop&w=2000&q=80"
            alt="Industrial metalworking lathe and CNC shop environment"
            className="w-full h-full object-cover opacity-15"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#121315] via-[#121315]/92 to-[#121315]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between pb-10 mb-12 border-b border-[#1C1E22] gap-6">
            <div>
              <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#C9A255] font-semibold mb-3">
                04 / WORKFLOW JOURNEY
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] !text-[#F2F1EC] leading-[1.12] max-w-2xl">
                Step-by-Step <span className="text-[#C9A255]">Production</span>
              </h2>
            </div>
            <p className="text-[#989DA6] text-base max-w-md leading-relaxed">
              Select any stage across the 6-step manufacturing lifecycle to inspect how MistryGems connects commercial approvals with shop-floor execution.
            </p>
          </div>

          {/* 6-Stage Pipeline Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-[#2A2D33] bg-[#0D0E10]/95 divide-y sm:divide-y-0 sm:divide-x divide-[#2A2D33] mb-8">
            {workflowStepLabels.map((label, idx) => {
              const active = idx === workflowIdx
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setWorkflowIdx(idx)}
                  className={`text-left p-4 sm:p-5 border-b-2 transition-colors ${
                    active
                      ? 'bg-[#1C1E22] border-[#B89347]'
                      : 'hover:bg-[#1C1E22]/60 border-transparent'
                  }`}
                >
                  <div className={`font-mono-tabular text-xs mb-1.5 ${active ? 'text-[#C9A255]' : 'text-[#989DA6]'}`}>
                    0{idx + 1}
                  </div>
                  <div className="font-display font-semibold text-sm text-[#F2F1EC]">{label}</div>
                </button>
              )
            })}
          </div>

          {/* Dynamic Stage Specification Viewport */}
          <div className="border border-[#2A2D33] bg-[#17191C] rounded-[4px] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#2A2D33]">
              <div>
                <div className="inline-flex items-center gap-2 font-mono-tabular text-xs text-[#C9A255] uppercase tracking-wider mb-4">
                  <span>{activeStage.code}</span>
                </div>
                <h3 className="font-display font-bold text-2xl sm:text-3xl !text-[#F2F1EC] mb-4">
                  {activeStage.title}
                </h3>
                <p className="text-[#A8ADB7] text-base leading-relaxed mb-8">{activeStage.desc}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-[#2A2D33]">
                  <div>
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#989DA6] mb-1">System Record</div>
                    <div className="text-sm font-medium text-[#F2F1EC]">{activeStage.record}</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#989DA6] mb-1">Primary Owner</div>
                    <div className="text-sm font-medium text-[#C9A255]">{activeStage.role}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-8 mt-8 border-t border-[#2A2D33]">
                <button
                  type="button"
                  onClick={() => stepWorkflow(-1)}
                  className="px-4 py-2 border border-[#2A2D33] hover:border-[#B89347] text-xs font-mono-tabular uppercase tracking-wider text-[#F2F1EC] rounded-[3px] transition-colors"
                >
                  ← Previous Stage
                </button>
                <span className="font-mono-tabular text-xs text-[#989DA6]">0{workflowIdx + 1} / 06</span>
                <button
                  type="button"
                  onClick={() => stepWorkflow(1)}
                  className="px-4 py-2 bg-[#B89347] hover:bg-[#C9A255] text-[#0D0E10] font-semibold text-xs font-mono-tabular uppercase tracking-wider rounded-[3px] transition-colors"
                >
                  Next Stage →
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#0D0E10] p-6 sm:p-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#1C1E22] font-mono-tabular text-xs">
                  <span className="text-[#989DA6]">LIVE SYSTEM ARTIFACT</span>
                  <span className="text-[#C9A255]">{activeStage.badge}</span>
                </div>
                <div className="space-y-3.5 font-mono-tabular text-xs">
                  {activeStage.artifacts.map(([key, val]) => (
                    <div key={key} className="p-3 bg-[#121315] border border-[#1C1E22] rounded-[2px]">
                      <div className="text-[10px] text-[#787D87] mb-1">{key}</div>
                      <div className="text-[#F2F1EC] font-medium">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-8 pt-4 border-t border-[#1C1E22] flex items-center justify-between text-[11px] font-mono-tabular text-[#787D87]">
                <span>AUDIT TRAIL: TIMESTAMPED</span>
                <span>MISTRYGEMS OS</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: TESTIMONIALS
      ===================================================================== */}
      <section id="testimonials" data-nav-theme="light" className="bg-[#F6F5F0] text-[#141517] py-20 lg:py-28 border-b border-[#DCDAD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between pb-10 mb-14 border-b border-[#DCDAD3] gap-6">
            <div>
              <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#9A7835] font-semibold mb-3">
                05 / TRUSTED BY MSMES
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] !text-[#141517] leading-[1.12]">
                What Workshop Owners <span className="text-[#9A7835]">Say</span>
              </h2>
            </div>
            <div className="font-mono-tabular text-xs text-[#52565E] uppercase tracking-wider">
              VERIFIED WORKSHOP &amp; PROCUREMENT PARTNERS
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border border-[#DCDAD3] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DCDAD3]">
            {[
              {
                tag: 'QUOTATION & FLOOR',
                quote: '“MistryGems cut our quotation turnaround from 2 days to 15 minutes. Every job on the shop floor is tracked in real time.”',
                name: 'Rajesh Mehta',
                role: 'Managing Director, Precision CNC Works',
              },
              {
                tag: 'PROCUREMENT & GST',
                quote: '“Finding verified MSME workshops and comparing GST-ready quotes has never been this seamless.”',
                name: 'Ananya Sharma',
                role: 'Procurement Lead, Apex Industrial',
              },
              {
                tag: 'BILLING & DISPATCH',
                quote: '“Our team eliminated manual spreadsheets completely. Billing, inventory, and dispatch are finally unified.”',
                name: 'Vikram Patel',
                role: 'Founder, Patel Tooling & Dies',
              },
            ].map((item) => (
              <article key={item.name} className="p-8 sm:p-9 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#ECEAE2] font-mono-tabular text-xs">
                    <span className="text-[#9A7835] font-semibold">★★★★★ 5.0</span>
                    <span className="text-[#787D87]">{item.tag}</span>
                  </div>
                  <blockquote className="font-display text-lg font-medium text-[#141517] leading-relaxed mb-8">
                    {item.quote}
                  </blockquote>
                </div>
                <div className="pt-5 border-t border-[#ECEAE2]">
                  <div className="font-display font-bold text-base text-[#141517]">{item.name}</div>
                  <div className="text-xs text-[#52565E] mt-0.5">{item.role}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 7: FINAL CTA
      ===================================================================== */}
      <section id="final-cta" data-nav-theme="dark" className="relative bg-[#121315] text-[#F2F1EC] py-24 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=2000&q=80"
            alt="Industrial workshop precision machining"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121315] via-[#121315]/95 to-[#121315]/82" />
          <div className="absolute inset-0 bg-engineering-grid-dark opacity-60" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-section">
          <div className="border border-[#2A2D33] bg-[#0D0E10]/92 p-8 sm:p-14 lg:p-16 rounded-[4px] corner-tick">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-8">
                <div className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[#C9A255] font-semibold mb-4">
                  06 / START ON WWW.MISTRYGEMS.IN
                </div>
                <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl !text-[#F2F1EC] leading-[1.1] mb-5">
                  Ready to Modernize <span className="text-[#C9A255]">Your Workshop?</span>
                </h2>
                <p className="text-[#A8ADB7] text-base sm:text-lg leading-relaxed max-w-2xl">
                  Join MistryGems today and streamline your jobs, GST quotations, inventory, and industry orders.
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="w-full py-4 px-6 bg-[#B89347] hover:bg-[#C9A255] text-[#0D0E10] font-semibold text-base rounded-[4px] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Get Started Now</span>
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-4 px-6 border border-[#2A2D33] hover:border-[#B89347] text-[#F2F1EC] font-medium text-base rounded-[4px] transition-colors text-center"
                >
                  Sign In
                </button>
                <div className="text-center font-mono-tabular text-[11px] text-[#989DA6] pt-1">
                  GST-READY • BUILT FOR INDIAN MANUFACTURING MSMEs
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 8: FOOTER — Matte Carbon (#0D0E10)
      ===================================================================== */}
      <footer className="bg-[#0D0E10] text-[#989DA6] border-t border-[#1C1E22] pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#1C1E22]">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3 text-[#F2F1EC] mb-4">
                <div className="w-8 h-8 border border-[#B89347]/85 bg-[#121315] flex items-center justify-center rounded-[3px] p-1">
                  <img src="/logo-icon.png" alt="Mistry Gems" className="w-full h-full object-contain" />
                </div>
                <span className="font-display font-bold text-lg tracking-tight">
                  Mistry <span className="text-[#C9A255]">Gems</span>
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#989DA6] max-w-sm mb-4">
                Connecting industries with manufacturing MSMEs. Manage lathe &amp; CNC jobs, GST quotations, inventory, production workflows, and dispatch from one unified platform.
              </p>
              <div className="text-xs text-[#989DA6] leading-relaxed mb-3">
                <strong className="text-[#F2F1EC]">Agni College of Technology</strong><br />
                Vels College Road, Thalambur, Navalur, Near Old Mahabalipuram Road, Chennai 600130
              </div>
              <div className="font-mono-tabular text-xs text-[#C8CCD4]">https://www.mistrygems.in</div>
            </div>

            <div className="lg:col-span-3">
              <h4 className="font-mono-tabular text-xs uppercase tracking-wider !text-[#F2F1EC] font-semibold mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#command-center" className="hover:text-[#C9A255] transition-colors">Smart Workshop Command Center</a></li>
                <li><a href="#features" className="hover:text-[#C9A255] transition-colors">Job Management</a></li>
                <li><a href="#feature-gst-quotes" className="hover:text-[#C9A255] transition-colors">GST Quotations &amp; Tax Engine</a></li>
                <li><a href="#feature-workflow-track" className="hover:text-[#C9A255] transition-colors">Workflow Tracking</a></li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="font-mono-tabular text-xs uppercase tracking-wider !text-[#F2F1EC] font-semibold mb-4">Operations</h4>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#capabilities" className="hover:text-[#C9A255] transition-colors">Reports &amp; Analytics</a></li>
                <li><a href="#capabilities" className="hover:text-[#C9A255] transition-colors">Notifications &amp; QC Alerts</a></li>
                <li><a href="#capabilities" className="hover:text-[#C9A255] transition-colors">Customer Directory</a></li>
                <li><a href="#workflow" className="hover:text-[#C9A255] transition-colors">Step-by-Step Production</a></li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h4 className="font-mono-tabular text-xs uppercase tracking-wider !text-[#F2F1EC] font-semibold mb-4">Workspace</h4>
              <ul className="space-y-2.5 text-sm">
                <li><button type="button" onClick={() => navigate('/signup')} className="hover:text-[#C9A255] transition-colors">Get Started Free</button></li>
                <li><button type="button" onClick={() => navigate('/login')} className="hover:text-[#C9A255] transition-colors">Log In to Workspace</button></li>
                <li><a href="#testimonials" className="hover:text-[#C9A255] transition-colors">MSME Testimonials</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono-tabular">
            <div>@2026 MistryGems (www.mistrygems.in). All rights reserved.</div>
            <div className="text-[#787D87]">CONNECTING INDUSTRIES WITH MANUFACTURING MSMEs</div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
