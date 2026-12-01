import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { WeeklyFlow } from '@/types/report.types'

interface WeeklyFlowBarsProps {
  data: WeeklyFlow[]
}

const SERIES = [
  { key: 'created', label: 'Açılan', className: 'bg-primary' },
  { key: 'completed', label: 'Tamamlanan', className: 'bg-chart-2' },
] as const

function formatWeek(weekStart: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${weekStart}T00:00:00`))
}

/**
 * Haftalık açılan / tamamlanan iş. İki seri yan yana, tek eksen; lejant
 * her zaman görünür, değer etiketi yalnızca bu haftada (son grup).
 * Ayrıntı üzerine gelince ipucunda.
 */
export function WeeklyFlowBars({ data }: WeeklyFlowBarsProps) {
  const [hovered, setHovered] = useState<number | null>(null)

  const total = data.reduce(
    (sum, week) => sum + week.created + week.completed,
    0,
  )
  if (total === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Son haftalarda hareket yok.
      </p>
    )
  }

  const max = Math.max(
    ...data.flatMap((week) => [week.created, week.completed]),
    1,
  )
  const lastIndex = data.length - 1

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span
              className={cn('size-2.5 rounded-sm', series.className)}
              aria-hidden="true"
            />
            {series.label}
          </li>
        ))}
      </ul>

      <div
        className="flex h-44 items-end gap-3 pt-5"
        role="img"
        aria-label="Son 8 haftada açılan ve tamamlanan iş emri sayısı"
      >
        {data.map((week, index) => (
          <div
            key={week.weekStart}
            className="relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5"
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            {hovered === index ? (
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-md border border-border bg-card px-2 py-1 text-xs whitespace-nowrap shadow-sm">
                <p className="font-medium">
                  {formatWeek(week.weekStart)} haftası
                </p>
                {SERIES.map((series) => (
                  <p key={series.key} className="flex items-center gap-1.5">
                    <span
                      className={cn('size-2 rounded-sm', series.className)}
                      aria-hidden="true"
                    />
                    {series.label}
                    <span className="mono ml-auto pl-3">
                      {week[series.key]}
                    </span>
                  </p>
                ))}
              </div>
            ) : null}

            {SERIES.map((series) => (
              <div
                key={series.key}
                className="flex h-full max-w-5 min-w-0 flex-1 flex-col items-center justify-end gap-1"
              >
                {index === lastIndex ? (
                  <span className="mono text-[0.6875rem] text-muted-foreground">
                    {week[series.key]}
                  </span>
                ) : null}
                <div
                  className={cn(
                    'w-full rounded-t transition-opacity',
                    series.className,
                    hovered !== null && hovered !== index && 'opacity-50',
                  )}
                  style={{
                    height: `${Math.max((week[series.key] / max) * 100, 2)}%`,
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-1.5 flex gap-3 border-t border-border pt-1.5">
        {data.map((week, index) => (
          <span
            key={week.weekStart}
            className="min-w-0 flex-1 truncate text-center text-[0.6875rem] text-muted-foreground"
          >
            {index === lastIndex ? 'Bu hafta' : formatWeek(week.weekStart)}
          </span>
        ))}
      </div>
    </div>
  )
}
