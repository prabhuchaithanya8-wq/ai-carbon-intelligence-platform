import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import Sidebar from '../components/Sidebar.jsx'
import PublicNavbar from '../components/PublicNavbar.jsx'
import Footer, { AppFooter } from '../components/Footer.jsx'

/** Public site layout — navbar on top, footer at bottom. Used by home, about, use-cases, contact, login, register. */
export function PublicLayout({ children, wide = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#f2f9f3] via-white to-[#e9f4ec] dark:from-[#0b0f0e] dark:via-[#0c1211] dark:to-[#0b0f0e]">
      <PublicNavbar />
      <main className={`mx-auto w-full flex-1 ${wide ? 'max-w-7xl' : 'max-w-6xl'} px-4 sm:px-6`}>{children}</main>
      <Footer />
    </div>
  )
}

/** Authenticated app layout — navbar + sidebar + footer. Used by both roles. */
export function DashboardLayout({ navItems }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div className="flex min-h-screen flex-col bg-[#f3f8f4] dark:bg-[#0b0f0e]">
      <Navbar onMenu={() => setMobileOpen((v) => !v)} />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1">
        <Sidebar items={navItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <main className="min-w-0 flex-1 p-4 sm:p-6 fade-in">
          <Outlet />
          <AppFooter />
        </main>
      </div>
    </div>
  )
}
