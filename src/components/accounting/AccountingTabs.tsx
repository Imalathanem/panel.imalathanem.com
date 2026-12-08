import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/cari/faturalar', label: 'Faturalar' },
  { to: '/cari/tahsilat', label: 'Tahsilat / Ödeme' },
  { to: '/cari/kasa', label: 'Kasa & Banka' },
] as const

/** Muhasebe sayfalarinin ustundeki sekmeler. Cariler: diger sekmelere uymayan her /cari yolu. */
export function AccountingTabs() {
  const { pathname } = useLocation()
  const active = TABS.find((tab) => pathname.startsWith(tab.to))?.to ?? '/cari'
  const items = [{ to: '/cari', label: 'Cariler' }, ...TABS]

  return (
    <nav aria-label="Muhasebe" className="-mt-2 mb-2 border-b border-border">
      <ul className="flex gap-1 overflow-x-auto">
        {items.map((item) => {
          const isActive = item.to === active
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-block border-b-2 px-3 py-2 text-sm whitespace-nowrap',
                  isActive
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
