import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatTileProps {
  label: string
  value: string | number
  hint?: string
  icon?: LucideIcon
  className?: string
}

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: StatTileProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-muted px-3.5 py-3',
        className,
      )}
    >
      <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
        {label}
      </dt>
      <dd className="mono mt-0.5 text-[1.35rem] leading-tight font-semibold tracking-tight text-foreground">
        {value}
      </dd>
      {hint ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export { StatTile }
