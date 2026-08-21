import { PROCESS_STEP_LABELS, PROCESS_STEPS, type ProcessStep } from '@/lib/process'
import { cn } from '@/lib/utils'

interface ProcessRailProps {
  steps: ProcessStep[]
  currentStep?: ProcessStep | null
  completedSteps?: ProcessStep[]
  counts?: Partial<Record<ProcessStep, number>>
  className?: string
}

/** Süreç adımlarını yatay ray olarak gösterir. Sıra her zaman PROCESS_STEPS sırasıdır. */
export function ProcessRail({
  steps,
  currentStep,
  completedSteps,
  counts,
  className,
}: ProcessRailProps) {
  const ordered = PROCESS_STEPS.filter((step) => steps.includes(step))

  if (ordered.length === 0) {
    return (
      <p className={cn('text-sm text-muted-foreground', className)}>
        Henüz süreç adımı seçilmemiş.
      </p>
    )
  }

  return (
    <ol className={cn('flex flex-wrap items-stretch gap-2', className)}>
      {ordered.map((step, index) => {
        const isCurrent = currentStep === step
        const isDone = completedSteps?.includes(step) ?? false

        return (
          <li key={step} className="flex items-center gap-2">
            <div
              className={cn(
                'rounded-lg border px-3 py-2',
                isCurrent && 'border-primary bg-primary/5',
                isDone && !isCurrent && 'border-status-ok/40 bg-status-ok/5',
                !isCurrent && !isDone && 'border-border bg-muted',
              )}
            >
              <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                {String(index + 1).padStart(2, '0')}
              </p>
              <p className="text-sm font-semibold">
                {PROCESS_STEP_LABELS[step]}
              </p>
              {counts?.[step] !== undefined ? (
                <p className="mono text-xs text-muted-foreground">
                  {counts[step]} iş
                </p>
              ) : null}
            </div>
            {index < ordered.length - 1 ? (
              <span className="text-muted-foreground" aria-hidden="true">
                →
              </span>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
