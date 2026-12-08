import type { ReactNode } from 'react'
import { StatTile } from '@/components/ui/stat-tile'
import { StatusChip } from '@/components/ui/status-chip'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4 py-10">
      <div
        className={cn(
          'grid w-full max-w-5xl overflow-hidden rounded-2xl border bg-card shadow-lg',
          'lg:grid-cols-[1.1fr_0.9fr]',
        )}
      >
        <section className="relative hidden overflow-hidden bg-foreground p-10 text-background lg:flex lg:flex-col lg:justify-between">
          <div className="grid-paper pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative">
            <p className="flex items-center gap-2 text-sm tracking-[0.2em] uppercase opacity-70">
              <span
                className="size-2 rounded-full bg-primary"
                aria-hidden="true"
              />
              İmalathanem
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight">
              Atölyenizi dijitalde yönetin
            </h1>
            <p className="mt-4 max-w-md opacity-75">
              Siparişlerinizi, üretim sürecinizi ve müşteri iletişiminizi tek
              panelden takip edin.
            </p>
          </div>

          <div className="relative space-y-4">
            <dl className="grid grid-cols-3 gap-2">
              <StatTile
                label="Açık"
                value="12"
                className="border-background/15 bg-background/10 text-background [&_dd]:text-background [&_dt]:text-background/70"
              />
              <StatTile
                label="Üretim"
                value="5"
                className="border-background/15 bg-background/10 text-background [&_dd]:text-background [&_dt]:text-background/70"
              />
              <StatTile
                label="Sevk"
                value="3"
                className="border-background/15 bg-background/10 text-background [&_dd]:text-background [&_dt]:text-background/70"
              />
            </dl>
            <div className="flex flex-wrap gap-2">
              <StatusChip tone="wait">Bekliyor</StatusChip>
              <StatusChip tone="run">Üretimde</StatusChip>
              <StatusChip tone="ok">Tamamlandı</StatusChip>
            </div>
            <p className="text-sm opacity-50">
              Satıcı paneli · imalathanem.com
            </p>
          </div>
        </section>

        <section className="p-8 sm:p-10">
          <div className="mb-8">
            <p className="text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
              Satıcı Paneli
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-muted-foreground">{subtitle}</p>
          </div>

          {children}

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {footer}
          </div>
        </section>
      </div>
    </div>
  )
}
