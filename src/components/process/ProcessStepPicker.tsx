import { Check } from 'lucide-react'
import {
  PROCESS_STEP_LABELS,
  PROCESS_STEPS,
  ROLE_LABELS,
  STEP_TO_ROLES,
  type ProcessStep,
} from '@/lib/process'
import { cn } from '@/lib/utils'

interface ProcessStepPickerProps {
  value: ProcessStep[]
  onChange: (steps: ProcessStep[]) => void
  disabled?: boolean
}

/** Onboarding ve Ayarlar aynı seçiciyi kullanır. */
export function ProcessStepPicker({
  value,
  onChange,
  disabled,
}: ProcessStepPickerProps) {
  const toggle = (step: ProcessStep, checked: boolean) => {
    onChange(
      checked
        ? PROCESS_STEPS.filter(
            (candidate) => candidate === step || value.includes(candidate),
          )
        : value.filter((candidate) => candidate !== step),
    )
  }

  return (
    <div className="space-y-2.5">
      {PROCESS_STEPS.map((step) => {
        const checked = value.includes(step)

        return (
          <label
            key={step}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition',
              checked
                ? 'border-primary bg-primary/5'
                : 'border-border hover:bg-accent/40',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={checked}
              disabled={disabled}
              onChange={(event) => toggle(step, event.target.checked)}
            />
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border',
                checked
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-card',
              )}
            >
              {checked ? <Check className="size-3.5" /> : null}
            </span>
            <span className="flex-1">
              <span className="block font-medium">
                {PROCESS_STEP_LABELS[step]}
              </span>
              <span className="text-sm text-muted-foreground">
                Rol:{' '}
                {STEP_TO_ROLES[step].map((role) => ROLE_LABELS[role]).join(', ')}
              </span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
