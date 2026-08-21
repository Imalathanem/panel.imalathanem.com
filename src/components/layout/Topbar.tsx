import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { UserMenu } from './UserMenu'

interface TopbarProps {
  onOpenSidebar: () => void
  collapsed: boolean
  onToggleCollapsed: () => void
}

export function Topbar({
  onOpenSidebar,
  collapsed,
  onToggleCollapsed,
}: TopbarProps) {
  const { profile } = useAuth()

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenSidebar}
          aria-label="Menüyü aç"
        >
          <Menu />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="hidden md:inline-flex"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {profile?.organization.name ?? 'İmalathanem'}
          </p>
          {profile?.organization.slug ? (
            <p className="mono truncate text-[0.6875rem] text-muted-foreground">
              {profile.organization.slug}
            </p>
          ) : null}
        </div>

        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
