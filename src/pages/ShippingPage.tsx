import { useQuery } from '@tanstack/react-query'
import { Plus, Search, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/ui/pagination'
import { QueryState } from '@/components/QueryState'
import { NewShipmentDialog } from '@/components/shipping/NewShipmentDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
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
import { canCreateShipment } from '@/lib/permissions'
import {
  formatDateTr,
  formatQuantity,
  isOverdue,
  SHIPMENT_STATUS_LABELS,
  SHIPMENT_STATUS_TONE,
} from '@/lib/shipping'
import { cn } from '@/lib/utils'
import { shippingService } from '@/services/shipping.service'
import {
  SHIPMENT_STATUSES,
  type Shipment,
  type ShipmentSort,
  type ShipmentStatus,
} from '@/types/shipping.types'

type StatusFilter = ShipmentStatus | 'hepsi'

export function ShippingPage() {
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('hepsi')
  const [sort, setSort] = useState<ShipmentSort>('yeni')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 250)

  const params = useMemo(
    () => ({
      page, search: debouncedSearch || undefined, status, sort }),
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
    queryKey: ['shipments', 'list', params],
    queryFn: () => shippingService.list(params),
  })

  const canCreate = canCreateShipment(profile?.user.role)
  const hasFilters = status !== 'hepsi' || debouncedSearch.trim().length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sevkiyat"
        description="Teslimatları takip edin."
        actions={
          canCreate ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" aria-hidden="true" />
              Yeni sevkiyat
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kod, müşteri veya adres ara…"
            className="pl-9"
          />
        </div>
        <div className="hidden flex-wrap gap-2 sm:flex">
          {(
            [
              ['hepsi', 'Hepsi'],
              ...SHIPMENT_STATUSES.map(
                (v) => [v, SHIPMENT_STATUS_LABELS[v]] as const,
              ),
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold',
                status === value
                  ? 'border-primary bg-primary/10 text-brand-dark'
                  : 'border-border text-muted-foreground hover:bg-accent/50',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Select
          aria-label="Sıralama"
          value={sort}
          onChange={(e) => setSort(e.target.value as ShipmentSort)}
          className="sm:ml-auto sm:w-48"
        >
          <option value="yeni">En yeni</option>
          <option value="termin">Termine göre</option>
          <option value="durum">Duruma göre</option>
        </Select>
      </div>

      <QueryState
        query={listQuery}
        skeleton={
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        }
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            icon={Truck}
            title={hasFilters ? 'Filtreye uyan sevkiyat yok' : 'Henüz sevkiyat yok'}
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatus('hepsi')
                  }}
                >
                  Filtreleri temizle
                </Button>
              ) : canCreate ? (
                <Button onClick={() => setDialogOpen(true)}>Yeni sevkiyat</Button>
              ) : null
            }
          />
        }
      >
        {({ items: rows }) => (
          <>
            <div className="hidden overflow-hidden rounded-lg border bg-card sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sevkiyat</TableHead>
                    <TableHead>Müşteri</TableHead>
                    <TableHead className="hidden md:table-cell">Paket</TableHead>
                    <TableHead>Termin</TableHead>
                    <TableHead>Durum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((item) => (
                    <Row key={item.id} item={item} />
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="flex flex-col gap-3 sm:hidden">
              {rows.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/sevkiyat/${item.id}`}
                    className="block rounded-lg border bg-card p-4"
                  >
                    <div className="flex justify-between gap-2">
                      <p className="mono text-sm font-semibold">{item.code}</p>
                      <StatusChip tone={SHIPMENT_STATUS_TONE[item.status]}>
                        {SHIPMENT_STATUS_LABELS[item.status]}
                      </StatusChip>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.customerName}
                    </p>
                  </Link>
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

      <NewShipmentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function Row({ item }: { item: Shipment }) {
  const navigate = useNavigate()
  return (
    <TableRow clickable onClick={() => navigate(`/sevkiyat/${item.id}`)}>
      <TableCell>
        <Link
          to={`/sevkiyat/${item.id}`}
          className="mono font-semibold text-brand-dark hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {item.code}
        </Link>
      </TableCell>
      <TableCell>{item.customerName}</TableCell>
      <TableCell className="mono hidden md:table-cell">
        {formatQuantity(item.packageCount)}
      </TableCell>
      <TableCell
        className={cn(
          'mono',
          isOverdue(item.dueDate, item.status) &&
            'font-semibold text-destructive',
        )}
      >
        {formatDateTr(item.dueDate)}
      </TableCell>
      <TableCell>
        <StatusChip tone={SHIPMENT_STATUS_TONE[item.status]}>
          {SHIPMENT_STATUS_LABELS[item.status]}
        </StatusChip>
      </TableCell>
    </TableRow>
  )
}
