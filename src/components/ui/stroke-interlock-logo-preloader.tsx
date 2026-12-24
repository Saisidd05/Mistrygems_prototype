"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "../../lib/utils"

export interface StrokeInterlockLogoPreloaderProps {
  /** Height in pixels when rendered inline; ignored when fullScreen is true */
  height?: number
  /** Whether to loop the stroke-interlock animation continuously (default: true) */
  loop?: boolean
  /** Render as a full-screen splash container */
  fullScreen?: boolean
  /** Optional brand title shown below the animated mark */
  brandName?: string
  /** Optional subtitle shown below the brand title */
  tagline?: string
  /** Optional callback fired after one full animation cycle when loop is false */
  onComplete?: () => void
  className?: string
}

/**
 * StrokeInterlockLogoPreloader
 * ────────────────────────────
 * Precision interlocking 5-stroke SVG animation modeled after the Mistry Gems
 * geometric monogram (Powder Blue → Soft Lavender → Warm Sunset Peach).
 */
export default function StrokeInterlockLogoPreloader({
  height = 420,
  loop = true,
  fullScreen = false,
  brandName = "MISTRY GEMS",
  tagline = "Precision Manufacturing OS",
  onComplete,
  className,
}: StrokeInterlockLogoPreloaderProps) {
  const [cycle, setCycle] = React.useState(0)

  React.useEffect(() => {
    if (loop) {
      const timer = window.setInterval(() => {
        setCycle((c) => c + 1)
      }, 3200)
      return () => window.clearInterval(timer)
    }
    if (onComplete) {
      const doneTimer = window.setTimeout(onComplete, 2450)
      return () => window.clearTimeout(doneTimer)
    }
  }, [loop, onComplete])

  // Five interlocking geometric segments matching the Mistry Gems monogram:
  // 1. Top-left angled roof bar (sky blue)
  // 2. Left M-pillar + inner chevron (sky blue → lavender → peach)
  // 3. Inner upper-right G-hook bar (sky blue → lavender)
  // 4. Lower-right diagonal interlock bar (peach)
  // 5. Right vertical pillar (warm peach)
  const pieces = [
    {
      id: "top-roof",
      d: "M 54 96 L 106 44 Q 112 38 118 44 L 128 54 Q 134 60 128 66 L 76 118 Z",
      strokeColor: "#7DD3FC",
      fillUrl: "url(#mg-grad-blue)",
      initial: { x: -18, y: -18 },
      delay: 0.05,
    },
    {
      id: "left-pillar",
      d: "M 48 106 L 102 160 Q 108 166 102 172 L 92 182 Q 86 188 80 182 L 72 174 L 72 224 L 48 200 Z",
      strokeColor: "#99D6F2",
      fillUrl: "url(#mg-grad-vertical)",
      initial: { x: -22, y: 14 },
      delay: 0.16,
    },
    {
      id: "inner-hook",
      d: "M 134 74 L 160 100 Q 166 106 160 112 L 150 122 Q 144 128 138 122 L 130 114 L 108 136 Q 102 142 96 136 L 86 126 Q 80 120 86 114 Z",
      strokeColor: "#DDD6FE",
      fillUrl: "url(#mg-grad-mid)",
      initial: { x: 18, y: -16 },
      delay: 0.28,
    },
    {
      id: "diag-bar",
      d: "M 166 116 L 166 144 L 114 196 Q 108 202 102 196 L 92 186 Q 86 180 92 174 Z",
      strokeColor: "#FDBA74",
      fillUrl: "url(#mg-grad-peach)",
      initial: { x: 20, y: 16 },
      delay: 0.4,
    },
    {
      id: "right-pillar",
      d: "M 166 162 L 166 200 L 142 224 L 142 186 Z",
      strokeColor: "#FB923C",
      fillUrl: "url(#mg-grad-peach-deep)",
      initial: { x: 16, y: 24 },
      delay: 0.52,
    },
  ]

  return (
    <div
      style={fullScreen ? undefined : { height }}
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden bg-[#0B0F17] text-white select-none",
        fullScreen ? "min-h-screen min-h-[100dvh]" : "rounded-3xl",
        className
      )}
    >
      {/* Ambient radial halo behind the interlocking mark */}
      <motion.div
        key={`halo-${cycle}`}
        initial={{ scale: 0.65, opacity: 0 }}
        animate={{ scale: [0.65, 1.15, 1], opacity: [0, 0.55, 0.35] }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(153,214,242,0.35) 0%, rgba(239,230,252,0.2) 48%, rgba(255,181,138,0.28) 78%, transparent 100%)",
        }}
      />

      {/* Precision Interlocking SVG Logo */}
      <motion.div
        key={`mark-${cycle}`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        <svg
          viewBox="0 0 214 260"
          className="h-36 w-36 sm:h-44 sm:w-44 drop-shadow-[0_14px_38px_rgba(125,211,252,0.22)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Mistry Gems Logo"
        >
          <defs>
            <linearGradient id="mg-grad-blue" x1="54" y1="44" x2="130" y2="118" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A5F3FC" />
              <stop offset="55%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
            <linearGradient id="mg-grad-vertical" x1="48" y1="106" x2="96" y2="224" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="48%" stopColor="#EFE6FC" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
            <linearGradient id="mg-grad-mid" x1="86" y1="74" x2="164" y2="138" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#99D6F2" />
              <stop offset="55%" stopColor="#EFE6FC" />
              <stop offset="100%" stopColor="#E9D5FF" />
            </linearGradient>
            <linearGradient id="mg-grad-peach" x1="90" y1="196" x2="166" y2="116" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFB58A" />
              <stop offset="55%" stopColor="#FDBA74" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
            <linearGradient id="mg-grad-peach-deep" x1="142" y1="162" x2="166" y2="224" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>

          {pieces.map((piece) => (
            <motion.g
              key={piece.id}
              initial={{ x: piece.initial.x, y: piece.initial.y, opacity: 0 }}
              animate={{ x: 0, y: 0, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: piece.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {/* Animated stroke trace */}
              <motion.path
                d={piece.d}
                stroke={piece.strokeColor}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.95 }}
                animate={{ pathLength: 1, opacity: [0.95, 1, 0.35] }}
                transition={{
                  duration: 0.95,
                  delay: piece.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
              {/* Smooth gradient fill interlock */}
              <motion.path
                d={piece.d}
                fill={piece.fillUrl}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.55,
                  delay: piece.delay + 0.52,
                  ease: "easeOut",
                }}
              />
            </motion.g>
          ))}
        </svg>

        {/* Brand Wordmark */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3 text-center"
        >
          <h1
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-[0.22em]"
            style={{
              background: "linear-gradient(90deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {brandName}
          </h1>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/60">
            {tagline}
          </p>
        </motion.div>

        {/* Precision Loading Bar */}
        <div className="mt-6 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 1.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full rounded-full"
            style={{
              background: "linear-gradient(90deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)",
            }}
          />
        </div>
      </motion.div>
    </div>
  )
}
