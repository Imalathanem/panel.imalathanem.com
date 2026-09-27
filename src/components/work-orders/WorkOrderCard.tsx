import { Link } from 'react-router-dom'
import { Meter } from '@/components/ui/meter'
import { StatusChip } from '@/components/ui/status-chip'
import {
  formatDateTr,
  formatQuantityWithUnit,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'
import { cn } from '@/lib/utils'
import type { WorkOrder } from '@/types/work-order.types'

/** Telefonda tablo yerine: dokunulabilir tek kart. */
export function WorkOrderCard({ order }: { order: WorkOrder }) {
  return (
    <Link
      to={`/is-emirleri/${order.id}`}
      className="block rounded-lg border border-border bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mono text-sm font-semibold">{order.code}</p>
          {order.title ? (
            <p className="mt-0.5 text-sm font-medium">{order.title}</p>
          ) : null}
          <p className="mt-0.5 text-sm text-muted-foreground">
            {order.customerName}
          </p>
        </div>
        <StatusChip tone={STATUS_TONE[order.status]}>
          {WORK_ORDER_STATUS_LABELS[order.status]}
        </StatusChip>
      </div>
      <Meter value={order.progress} className="mt-3" />
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>{formatQuantityWithUnit(order.quantity, order.unit)}</span>
        <span
          className={cn(
            'mono',
            isOverdue(order.dueDate, order.status) &&
              'font-semibold text-destructive',
          )}
        >
          {formatDateTr(order.dueDate)}
        </span>
      </div>
    </Link>
  )
}
