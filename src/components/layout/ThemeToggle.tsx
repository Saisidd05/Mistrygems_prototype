import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'

interface ThemeToggleProps {
  className?: string
  showLabel?: boolean
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--mg-border-strong)] bg-[var(--mg-card)] text-[var(--mg-text)] transition-colors hover:border-[#22C3E6]',
        showLabel ? 'px-3.5 py-2 text-xs font-semibold' : 'h-10 w-10',
        className
      )}
    >
      {isDark ? (
        <Sun size={17} strokeWidth={1.75} className="text-[#22C3E6]" />
      ) : (
        <Moon size={17} strokeWidth={1.75} className="text-[#0B1F4D]" />
      )}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </motion.button>
  )
}
