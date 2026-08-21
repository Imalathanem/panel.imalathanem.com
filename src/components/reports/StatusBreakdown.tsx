import { cn } from '@/lib/utils'
import { statusDotVariants } from '@/components/ui/status-chip-variants'

type Tone = 'wait' | 'run' | 'ship' | 'ok'

export interface StatusRow {
  label: string
  count: number
  tone: Tone
}

interface StatusBreakdownProps {
  rows: StatusRow[]
}

const BAR_TONE: Record<Tone, string> = {
  wait: 'bg-status-wait',
  run: 'bg-status-run',
  ship: 'bg-status-ship',
  ok: 'bg-status-ok',
}

/**
 * Durum dağılımı. Durum renkleri ayrılmış paletten gelir ve her zaman
 * etiketle birlikte görünür — kimlik hiçbir zaman yalnız renge bağlı değil.
 */
export function StatusBreakdown({ rows }: StatusBreakdownProps) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)

  if (total === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Bu aralıkta kayıt yok.
      </p>
    )
  }

  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const percent = Math.round((row.count / total) * 100)

        return (
          <li key={row.label}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(statusDotVariants({ tone: row.tone }))}
                  aria-hidden="true"
                />
                {row.label}
              </span>
              <span className="mono text-muted-foreground">
                {row.count}
                <span className="ml-1.5 text-xs">%{percent}</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn('h-full rounded-full', BAR_TONE[row.tone])}
                style={{ width: `${percent}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
