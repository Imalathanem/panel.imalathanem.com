import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import type { CountByKey } from '@/types/report.types'

interface StepLoadProps {
  /** Organizasyonun süreç sırası; satırlar bu sırayla dizilir. */
  steps: ProcessStep[]
  counts: CountByKey<ProcessStep>[]
}

/**
 * Açık işlerin hangi adımda beklediği. Tek seri, tek renk: çubuk yalnızca
 * büyüklüğü taşır, adım adı ve sayı her zaman metin olarak görünür.
 */
export function StepLoad({ steps, counts }: StepLoadProps) {
  if (steps.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Henüz süreç adımı seçilmemiş.
      </p>
    )
  }

  const rows = steps.map((step) => ({
    step,
    count: counts.find((row) => row.key === step)?.count ?? 0,
  }))
  const max = Math.max(...rows.map((row) => row.count), 1)
  const total = rows.reduce((sum, row) => sum + row.count, 0)

  if (total === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Bekleyen açık iş yok.
      </p>
    )
  }

  return (
    <ol className="space-y-3">
      {rows.map((row, index) => (
        <li key={row.step}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="mono mr-2 text-xs text-muted-foreground">
                {String(index + 1).padStart(2, '0')}
              </span>
              {PROCESS_STEP_LABELS[row.step]}
            </span>
            <span className="mono text-muted-foreground">{row.count} iş</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(row.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}
