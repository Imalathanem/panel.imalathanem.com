import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { WorkOrderCard } from '@/components/work-orders/WorkOrderCard'
import { STATUS_TONE, WORK_ORDER_STATUS_LABELS } from '@/lib/work-order'
import { workOrdersService } from '@/services/work-orders.service'
import {
  WORK_ORDER_STATUSES,
  type WorkOrderSort,
  type WorkOrderStatus,
} from '@/types/work-order.types'

/** Her sütun en fazla bu kadar kart gösterir; fazlası liste görünümüne gider. */
const COLUMN_LIMIT = 50

interface WorkOrderBoardProps {
  search?: string
  sort: WorkOrderSort
}

/** Durum bazlı pano: her durum ayrı sütun, kart tıklanınca iş emri açılır. */
export function WorkOrderBoard({ search, sort }: WorkOrderBoardProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {WORK_ORDER_STATUSES.map((status) => (
        <BoardColumn key={status} status={status} search={search} sort={sort} />
      ))}
    </div>
  )
}

function BoardColumn({
  status,
  search,
  sort,
}: WorkOrderBoardProps & { status: WorkOrderStatus }) {
  const params = { status, search, sort, pageSize: COLUMN_LIMIT }
  const query = useQuery({
    queryKey: ['work-orders', 'board', params],
    queryFn: () => workOrdersService.list(params),
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  return (
    <section
      aria-label={WORK_ORDER_STATUS_LABELS[status]}
      className="flex min-h-40 flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3"
    >
      <header className="flex items-center justify-between">
        <StatusChip tone={STATUS_TONE[status]}>
          {WORK_ORDER_STATUS_LABELS[status]}
        </StatusChip>
        <span className="mono text-xs text-muted-foreground">{total}</span>
      </header>

      {query.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Yüklenemedi.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            Tekrar dene
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Bu aşamada iş emri yok.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((order) => (
            <li key={order.id}>
              <WorkOrderCard order={order} />
            </li>
          ))}
        </ul>
      )}

      {total > items.length ? (
        <Link
          to={`/is-emirleri?durum=${status}`}
          className="text-center text-xs font-semibold text-brand-dark hover:underline"
        >
          Tümünü gör ({total})
        </Link>
      ) : null}
    </section>
  )
}
