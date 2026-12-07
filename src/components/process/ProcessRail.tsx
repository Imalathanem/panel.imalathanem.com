import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import { cn } from '@/lib/utils'

interface ProcessRailProps {
  steps: ProcessStep[]
  currentStep?: ProcessStep | null
  completedSteps?: ProcessStep[]
  counts?: Partial<Record<ProcessStep, number>>
  /** Sihirbazda o an görüntülenen adım; devam eden adımdan farklı olabilir. */
  activeStep?: ProcessStep | null
  /** Verilirse ray tıklanabilir olur — yalnızca listelenen adımlar. */
  selectableSteps?: ProcessStep[]
  onSelectStep?: (step: ProcessStep) => void
  className?: string
}

/** Süreç adımlarını yatay ray olarak gösterir. Sıra, verilen dizinin sırasıdır. */
export function ProcessRail({
  steps,
  currentStep,
  completedSteps,
  counts,
  activeStep,
  selectableSteps,
  onSelectStep,
  className,
}: ProcessRailProps) {
  if (steps.length === 0) {
    return (
      <p className={cn('text-sm text-muted-foreground', className)}>
        Henüz süreç adımı seçilmemiş.
      </p>
    )
  }

  return (
    <ol className={cn('flex flex-wrap items-stretch gap-2', className)}>
      {steps.map((step, index) => {
        const isCurrent = currentStep === step
        const isDone = completedSteps?.includes(step) ?? false
        const isActive = activeStep === step
        const selectable =
          Boolean(onSelectStep) && (selectableSteps?.includes(step) ?? false)

        const body = (
          <>
            <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
              {String(index + 1).padStart(2, '0')}
            </p>
            <p className="text-sm font-semibold">{PROCESS_STEP_LABELS[step]}</p>
            {counts?.[step] !== undefined ? (
              <p className="mono text-xs text-muted-foreground">
                {counts[step]} iş
              </p>
            ) : null}
          </>
        )

        const boxClass = cn(
          'rounded-lg border px-3 py-2 text-left',
          isCurrent && 'border-primary bg-primary/5',
          isDone && !isCurrent && 'border-status-ok/40 bg-status-ok/5',
          !isCurrent && !isDone && 'border-border bg-muted',
          isActive && 'ring-2 ring-ring',
          selectable
            ? 'cursor-pointer hover:border-primary'
            : onSelectStep && 'opacity-60',
        )

        return (
          <li key={step} className="flex items-center gap-2">
            {selectable ? (
              <button
                type="button"
                className={boxClass}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => onSelectStep?.(step)}
              >
                {body}
              </button>
            ) : (
              <div className={boxClass}>{body}</div>
            )}
            {index < steps.length - 1 ? (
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
