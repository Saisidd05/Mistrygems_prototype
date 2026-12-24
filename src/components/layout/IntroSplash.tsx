import React, { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import StrokeInterlockLogoPreloader from '../ui/stroke-interlock-logo-preloader'

export function IntroSplash() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return false
    return !sessionStorage.getItem('mg_intro_seen')
  })

  const finishIntro = useCallback(() => {
    sessionStorage.setItem('mg_intro_seen', '1')
    setVisible(false)
  }, [])

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem('mg_intro_seen', '1')
    const safetyTimer = window.setTimeout(finishIntro, 2700)
    return () => window.clearTimeout(safetyTimer)
  }, [visible, finishIntro])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[999] overflow-hidden bg-[#0B0F17]"
        >
          <StrokeInterlockLogoPreloader
            fullScreen
            loop={false}
            brandName="MISTRY GEMS"
            tagline="Precision Manufacturing OS"
            onComplete={finishIntro}
          />
          <button
            type="button"
            onClick={finishIntro}
            className="fixed right-5 top-5 z-[1000] rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-white/70 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
