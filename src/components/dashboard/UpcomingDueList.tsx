import { Link } from 'react-router-dom'
import { StatusChip } from '@/components/ui/status-chip'
import { cn } from '@/lib/utils'
import {
  describeDue,
  formatDateTr,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'
import type { UpcomingWorkOrderRow } from '@/types/report.types'

export function UpcomingDueList({ rows }: { rows: UpcomingWorkOrderRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Önümüzdeki 7 günde termini dolan iş yok.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const late = isOverdue(row.dueDate, row.status)

        return (
          <li
            key={row.id}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="min-w-0">
              <Link
                to={`/is-emirleri/${row.id}`}
                className="mono text-sm font-semibold text-brand-dark hover:underline"
              >
                {row.code}
              </Link>
              <p className="truncate text-sm text-muted-foreground">
                {row.title ? `${row.title} · ` : ''}
                {row.customerName}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span
                className={cn(
                  'mono text-xs',
                  late ? 'font-semibold text-destructive' : 'text-foreground',
                )}
              >
                {formatDateTr(row.dueDate)} · {describeDue(row.dueDate)}
              </span>
              <StatusChip tone={STATUS_TONE[row.status]}>
                {WORK_ORDER_STATUS_LABELS[row.status]}
              </StatusChip>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
