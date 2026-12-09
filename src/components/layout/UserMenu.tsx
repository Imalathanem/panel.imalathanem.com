import { ChevronDown, LogOut, Settings, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useOnClickOutside } from '@/hooks/useOnClickOutside'
import { ROLE_LABELS } from '@/lib/process'
import { cn } from '@/lib/utils'

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
}

export function UserMenu() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])
  useOnClickOutside(containerRef, close, open)

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  if (!profile) return null

  const { user } = profile
  const isOwner = user.role === 'owner'

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/giris', { replace: true })
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-brand-dark"
          aria-hidden="true"
        >
          {initials(user.name)}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block truncate text-sm font-medium">
            {user.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {user.roleName ?? ROLE_LABELS[user.role]}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-56 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
          {isOwner ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-accent/60"
              onClick={() => {
                setOpen(false)
                navigate('/ayarlar')
              }}
            >
              <Settings className="size-4" aria-hidden="true" />
              Ayarlar
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-accent/60"
            onClick={() => {
              setOpen(false)
              navigate('/guvenlik')
            }}
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            Güvenlik
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
          >
            <LogOut className="size-4" aria-hidden="true" />
            Çıkış yap
          </button>
        </div>
      ) : null}
    </div>
  )
}
