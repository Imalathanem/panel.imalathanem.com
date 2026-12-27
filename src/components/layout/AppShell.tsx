import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AdSenseSlot } from '@/components/ads/AdSenseSlot'
import { ClarityConsentBar } from '@/components/ClarityConsent'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

const COLLAPSED_KEY = 'imalathanem.sidebarCollapsed'

export function AppShell() {
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarPath, setSidebarPath] = useState(location.pathname)
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSED_KEY) === '1',
  )

  if (location.pathname !== sidebarPath) {
    setSidebarPath(location.pathname)
    if (sidebarOpen) setSidebarOpen(false)
  }

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value
      localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0')
      return next
    })
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenSidebar={() => setSidebarOpen(true)}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={location.pathname} className="animate-enter">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
            <AdSenseSlot />
          </div>
        </main>
        <ClarityConsentBar />
      </div>
    </div>
  )
}
