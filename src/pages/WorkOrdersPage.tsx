import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Columns3, List, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/ui/pagination'
import { QueryState } from '@/components/QueryState'
import { NewWorkOrderDialog } from '@/components/work-orders/NewWorkOrderDialog'
import { WorkOrderBoard } from '@/components/work-orders/WorkOrderBoard'
import { WorkOrderCard } from '@/components/work-orders/WorkOrderCard'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Meter } from '@/components/ui/meter'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { canCreateWorkOrder } from '@/lib/permissions'
import {
  formatDateTr,
  formatQuantityWithUnit,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'
import { workOrdersService } from '@/services/work-orders.service'
import {
  WORK_ORDER_STATUSES,
  type WorkOrder,
  type WorkOrderSort,
  type WorkOrderStatus,
} from '@/types/work-order.types'
import { cn } from '@/lib/utils'

type StatusFilter = WorkOrderStatus | 'hepsi'

function readStatusParam(value: string | null): StatusFilter {
  return WORK_ORDER_STATUSES.includes(value as WorkOrderStatus)
    ? (value as WorkOrderStatus)
    : 'hepsi'
}

export function WorkOrdersPage() {
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  // Üretim ve sevkiyat ayrı sayfa degil: durum filtresi adreste tutulur,
  // boylece "uretimde" veya "sevkiyatta" gorunumu paylasilabilir ve
  // eski /uretim, /sevkiyat baglantilari buraya yonlenebilir.
  const [searchParams, setSearchParams] = useSearchParams()
  const status = readStatusParam(searchParams.get('durum'))
  const [sort, setSort] = useState<WorkOrderSort>('yeni')
  // Pano görünümü de adreste tutulur: paylaşılabilir, yenilemede korunur.
  const isBoard = searchParams.get('gorunum') === 'pano'

  const setView = (board: boolean) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        if (board) {
          params.set('gorunum', 'pano')
          // Pano zaten tüm durumları sütun olarak gösterir.
          params.delete('durum')
        } else params.delete('gorunum')
        return params
      },
      { replace: true },
    )
  }

  const setStatus = (next: StatusFilter) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        if (next === 'hepsi') params.delete('durum')
        else params.set('durum', next)
        return params
      },
      { replace: true },
    )
  }
  const [dialogOpen, setDialogOpen] = useState(false)
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 250)

  const params = useMemo(
    () => ({
      page,
      search: debouncedSearch || undefined,
      status,
      sort,
    }),
    [debouncedSearch, status, sort, page],
  )

  // Filtre degisince listenin ortasinda kalmamak icin basa don.
  // Render sirasinda duzeltme: effect ile setState cascading render yaratir.
  const filterKey = `${debouncedSearch}|${status}|${sort}`
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
  }

  const listQuery = useQuery({
    queryKey: ['work-orders', 'list', params],
    queryFn: () => workOrdersService.list(params),
    enabled: !isBoard,
  })

  const canCreate = canCreateWorkOrder(profile?.user)
  const hasActiveFilters =
    status !== 'hepsi' || debouncedSearch.trim().length > 0

  const clearFilters = () => {
    setSearch('')
    setStatus('hepsi')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="İş emirleri"
        description="Açık ve tamamlanan işleri takip edin."
        actions={
          canCreate ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" aria-hidden="true" />
              Yeni iş emri
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Kod, başlık, müşteri veya ürün ara…"
            className="pl-9"
            aria-label="İş emri ara"
          />
        </div>

        <div className="hidden flex-wrap gap-2 sm:flex">
          {isBoard
            ? null
            : (
                [
                  ['hepsi', 'Hepsi'],
                  ...WORK_ORDER_STATUSES.map(
                    (value) =>
                      [value, WORK_ORDER_STATUS_LABELS[value]] as const,
                  ),
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                    status === value
                      ? 'border-primary bg-primary/10 text-brand-dark'
                      : 'border-border text-muted-foreground hover:bg-accent/50',
                  )}
                >
                  {label}
                </button>
              ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="Görünüm"
            className="flex gap-1 rounded-md border border-border p-0.5"
          >
            <Button
              type="button"
              size="sm"
              variant={isBoard ? 'ghost' : 'secondary'}
              aria-pressed={!isBoard}
              onClick={() => setView(false)}
            >
              <List className="mr-1.5 size-4" aria-hidden="true" />
              Liste
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isBoard ? 'secondary' : 'ghost'}
              aria-pressed={isBoard}
              onClick={() => setView(true)}
            >
              <Columns3 className="mr-1.5 size-4" aria-hidden="true" />
              Pano
            </Button>
          </div>
          <Select
            className={cn('sm:hidden', isBoard && 'hidden')}
            aria-label="Durum filtresi"
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
          >
            <option value="hepsi">Hepsi</option>
            {WORK_ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {WORK_ORDER_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sıralama"
            value={sort}
            onChange={(event) => setSort(event.target.value as WorkOrderSort)}
            className="sm:ml-auto sm:w-48"
          >
            <option value="yeni">En yeni</option>
            <option value="termin">Termine göre</option>
            <option value="durum">Duruma göre</option>
          </Select>
        </div>
      </div>

      {isBoard ? (
        <WorkOrderBoard search={debouncedSearch || undefined} sort={sort} />
      ) : (
        <>
          <QueryState
            query={listQuery}
            skeleton={
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            }
            isEmpty={(data) => data.items.length === 0}
            empty={
              hasActiveFilters ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Filtreye uyan iş emri yok"
                  description="Arama veya durum filtresini temizleyip tekrar deneyin."
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearFilters}
                    >
                      Filtreleri temizle
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={ClipboardList}
                  title="Henüz iş emri yok"
                  description="İlk iş emrini oluşturarak başlayın."
                  action={
                    canCreate ? (
                      <Button type="button" onClick={() => setDialogOpen(true)}>
                        Yeni iş emri
                      </Button>
                    ) : null
                  }
                />
              )
            }
          >
            {({ items: orders }) => (
              <>
                <div className="hidden overflow-hidden rounded-lg border border-border bg-card sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>İş emri</TableHead>
                        <TableHead className="hidden sm:table-cell">
                          Müşteri
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                          Ürün
                        </TableHead>
                        <TableHead className="hidden text-right md:table-cell">
                          Adet
                        </TableHead>
                        <TableHead>Termin</TableHead>
                        <TableHead>Durum</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => (
                        <OrderTableRow key={order.id} order={order} />
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <ul className="flex flex-col gap-3 sm:hidden">
                  {orders.map((order) => (
                    <li key={order.id}>
                      <WorkOrderCard order={order} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </QueryState>

          {listQuery.data ? (
            <Pagination
              page={listQuery.data.page}
              pageSize={listQuery.data.pageSize}
              total={listQuery.data.total}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <NewWorkOrderDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function OrderTableRow({ order }: { order: WorkOrder }) {
  const navigate = useNavigate()
  const overdue = isOverdue(order.dueDate, order.status)

  return (
    <TableRow clickable onClick={() => navigate(`/is-emirleri/${order.id}`)}>
      <TableCell>
        <Link
          to={`/is-emirleri/${order.id}`}
          className="mono font-semibold text-brand-dark hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          {order.code}
        </Link>
        {/* Baslik alani sonradan eklendi: eski kayitlarda bos, satir kod ile kalir. */}
        {order.title ? (
          <p className="mt-0.5 text-sm font-medium">{order.title}</p>
        ) : null}
        <Meter value={order.progress} className="mt-1.5 max-w-36" />
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        {order.customerName}
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        {order.productName || '—'}
      </TableCell>
      <TableCell className="mono hidden text-right md:table-cell">
        {formatQuantityWithUnit(order.quantity, order.unit)}
      </TableCell>
      <TableCell
        className={cn('mono', overdue && 'font-semibold text-destructive')}
      >
        {formatDateTr(order.dueDate)}
      </TableCell>
      <TableCell>
        <StatusChip tone={STATUS_TONE[order.status]}>
          {WORK_ORDER_STATUS_LABELS[order.status]}
        </StatusChip>
      </TableCell>
    </TableRow>
  )
}
