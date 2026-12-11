import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function IntroSplash() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return false
    return !sessionStorage.getItem('mg_intro_seen')
  })

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem('mg_intro_seen', '1')
    const timer = setTimeout(() => setVisible(false), 900)
    return () => clearTimeout(timer)
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[999] flex items-center justify-center overflow-hidden bg-[#0A1128]"
        >
          {/* Soft gradient circle expanding from logo */}
          <motion.div
            initial={{ scale: 0.2, opacity: 0.85 }}
            animate={{ scale: 18, opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-28 w-28 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(34,195,230,0.48) 0%, rgba(11,31,77,0.35) 55%, transparent 75%)',
            }}
          />
          <motion.div
            initial={{ scale: 0.82, opacity: 0 }}
            animate={{ scale: 1.05, opacity: 1 }}
            exit={{ scale: 1.2, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center gap-3"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B1F4D] p-2.5 ring-2 ring-[#22C3E6]/50 shadow-[0_0_40px_rgba(34,195,230,0.35)]">
              <img src="/logo-icon.png" alt="Mistry Gems" className="h-full w-full object-contain" />
            </div>
            <span className="font-heading text-lg font-extrabold tracking-tight text-white">
              Mistry <span className="text-[#22C3E6]">Gems</span>
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
