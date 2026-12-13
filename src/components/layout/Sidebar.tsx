import { X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { hasFullAccess } from '@/lib/plan'
import { PROCESS_STEP_LABELS, PROCESS_STEPS } from '@/lib/process'
import { cn } from '@/lib/utils'
import { SOON_ITEMS, visibleNavItems } from './nav-items'

interface SidebarProps {
  open: boolean
  onClose: () => void
  collapsed: boolean
}

export function Sidebar({ open, onClose, collapsed }: SidebarProps) {
  const { profile } = useAuth()
  const items = visibleNavItems(
    profile?.user,
    hasFullAccess(profile?.organization),
  )
  const steps = profile?.organization.processSteps ?? []
  const orderedSteps = PROCESS_STEPS.filter((step) => steps.includes(step))

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-foreground/45 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[transform,width] duration-300 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'md:w-16' : 'md:w-60',
        )}
      >
        <div className="flex items-center gap-2.5 px-4 py-4">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
            aria-hidden="true"
          >
            İ
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate font-semibold tracking-[-0.03em]">
                İmalathanem
              </p>
              <p className="mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
                Panel
              </p>
            </div>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="ml-auto md:hidden"
            onClick={onClose}
            aria-label="Menüyü kapat"
          >
            <X />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Ana menü">
          {!collapsed ? (
            <p className="px-2 pb-1.5 text-[0.625rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Menü
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors duration-200 ease-out',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )
                  }
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? item.label : null}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Tum alanlar acildiginda bolum tamamen kaybolur. */}
          {!collapsed && SOON_ITEMS.length > 0 ? (
            <>
              <p className="mt-5 px-2 pb-1.5 text-[0.625rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Yakında
              </p>
              <ul className="flex flex-col gap-0.5">
                {SOON_ITEMS.map((item) => (
                  <li key={item.label}>
                    <span
                      aria-disabled="true"
                      className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground/70"
                    >
                      <item.icon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      {item.label}
                      <Badge variant="muted" className="ml-auto">
                        Yakında
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </nav>

        {!collapsed ? (
          <div className="border-t border-sidebar-border px-4 py-3">
            <p className="text-[0.625rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Süreciniz
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {orderedSteps.length > 0
                ? orderedSteps
                    .map((step) => PROCESS_STEP_LABELS[step])
                    .join(' → ')
                : 'Adım seçilmedi'}
            </p>
          </div>
        ) : null}
      </aside>
    </>
  )
}
