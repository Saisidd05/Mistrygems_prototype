import React from 'react'
import { motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { FloatingSidebar } from './FloatingSidebar'
import { Topbar } from './Topbar'
import { SidebarProvider } from '../../context/SidebarContext'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <SidebarProvider>
      <div className="app-container">
        <FloatingSidebar />
        <div className="main-content">
          <Topbar />
          <main className="page-content">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[1440px]"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
