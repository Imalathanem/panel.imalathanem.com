import { cn } from '@/lib/utils'

interface MeterProps {
  value: number
  label?: string
  className?: string
}

function Meter({ value, label = 'İlerleme', className }: MeterProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-full bg-foreground/10',
        className,
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width]',
          clamped === 100 ? 'bg-status-ok' : 'bg-brand',
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export { Meter }
