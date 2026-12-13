import { useState } from 'react'
import { cn } from '@/lib/utils'

export interface MonthlyPoint {
  /** YYYY-MM */
  month: string
  count: number
}

interface MonthlyBarsProps {
  data: MonthlyPoint[]
  label: string
}

const MONTH_LABELS = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
]

function formatMonth(month: string): string {
  const [year, monthIndex] = month.split('-')
  return `${MONTH_LABELS[Number(monthIndex) - 1] ?? month} ${year?.slice(2) ?? ''}`
}

/**
 * Tek serili aylık hacim grafiği. Tek seri olduğu için lejant yok —
 * başlık seriyi zaten adlandırıyor. Değer etiketi yalnızca en yüksek
 * ve son ayda; her çubuğa sayı basmak grafiği okunmaz yapar.
 */
export function MonthlyBars({ data, label }: MonthlyBarsProps) {
  const [hovered, setHovered] = useState<number | null>(null)

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Bu aralıkta kayıt yok.
      </p>
    )
  }

  const max = Math.max(...data.map((point) => point.count), 1)
  const lastIndex = data.length - 1
  const peakIndex = data.reduce(
    (best, point, index) =>
      point.count > (data[best]?.count ?? 0) ? index : best,
    0,
  )

  return (
    <div>
      <div
        className="flex h-44 items-end gap-1.5"
        role="img"
        aria-label={label}
      >
        {data.map((point, index) => {
          const heightPercent = (point.count / max) * 100
          const showValue = index === peakIndex || index === lastIndex

          return (
            <div
              key={point.month}
              className="relative flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            >
              {hovered === index ? (
                <div className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-md border border-border bg-card px-2 py-1 text-xs whitespace-nowrap shadow-sm">
                  <span className="font-medium">
                    {formatMonth(point.month)}
                  </span>
                  {' · '}
                  <span className="mono">{point.count}</span>
                </div>
              ) : null}

              {showValue ? (
                <span className="mono text-[0.6875rem] text-muted-foreground">
                  {point.count}
                </span>
              ) : null}

              <div
                className={cn(
                  'w-full rounded-t bg-primary transition-opacity',
                  hovered !== null && hovered !== index && 'opacity-50',
                )}
                style={{ height: `${Math.max(heightPercent, 2)}%` }}
              />
            </div>
          )
        })}
      </div>

      {/* Eksen: çizgi değil ince ayraç; grid çizgileri veriyi bastırmasın. */}
      <div className="mt-1.5 flex gap-1.5 border-t border-border pt-1.5">
        {data.map((point) => (
          <span
            key={point.month}
            className="min-w-0 flex-1 truncate text-center text-[0.6875rem] text-muted-foreground"
          >
            {formatMonth(point.month)}
          </span>
        ))}
      </div>
    </div>
  )
}
