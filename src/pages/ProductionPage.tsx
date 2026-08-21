import { useQuery } from '@tanstack/react-query'
import { Factory, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/ui/pagination'
import { QueryState } from '@/components/QueryState'
import { NewProductionDialog } from '@/components/production/NewProductionDialog'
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
import { canCreateProduction } from '@/lib/permissions'
import {
  formatDateTr,
  formatQuantity,
  isOverdue,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_TONE,
  PRODUCTION_UNIT_LABELS,
} from '@/lib/production'
import { cn } from '@/lib/utils'
import { productionService } from '@/services/production.service'
import {
  PRODUCTION_STATUSES,
  type ProductionJob,
  type ProductionSort,
  type ProductionStatus,
} from '@/types/production.types'

type StatusFilter = ProductionStatus | 'hepsi'

export function ProductionPage() {
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('hepsi')
  const [sort, setSort] = useState<ProductionSort>('yeni')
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
    queryKey: ['production', 'list', params],
    queryFn: () => productionService.list(params),
  })

  const canCreate = canCreateProduction(profile?.user.role)
  const hasActiveFilters =
    status !== 'hepsi' || debouncedSearch.trim().length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Üretim"
        description="Üretim emirlerini takip edin."
        actions={
          canCreate ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" aria-hidden="true" />
              Yeni üretim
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
            placeholder="Kod, ürün veya iş emri ara…"
            className="pl-9"
            aria-label="Üretim ara"
          />
        </div>
        <div className="hidden flex-wrap gap-2 sm:flex">
          {(
            [
              ['hepsi', 'Hepsi'],
              ...PRODUCTION_STATUSES.map(
                (value) =>
                  [value, PRODUCTION_STATUS_LABELS[value]] as const,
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
          <Select
            className="sm:hidden"
            aria-label="Durum filtresi"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as StatusFilter)
            }
          >
            <option value="hepsi">Hepsi</option>
            {PRODUCTION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {PRODUCTION_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sıralama"
            value={sort}
            onChange={(event) =>
              setSort(event.target.value as ProductionSort)
            }
            className="sm:ml-auto sm:w-48"
          >
            <option value="yeni">En yeni</option>
            <option value="termin">Termine göre</option>
            <option value="durum">Duruma göre</option>
          </Select>
        </div>
      </div>

      <QueryState
        query={listQuery}
        skeleton={
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        }
        isEmpty={(data) => data.items.length === 0}
        empty={
          hasActiveFilters ? (
            <EmptyState
              icon={Factory}
              title="Filtreye uyan üretim yok"
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatus('hepsi')
                  }}
                >
                  Filtreleri temizle
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Factory}
              title="Henüz üretim emri yok"
              action={
                canCreate ? (
                  <Button type="button" onClick={() => setDialogOpen(true)}>
                    Yeni üretim
                  </Button>
                ) : null
              }
            />
          )
        }
      >
        {({ items: jobs }) => (
          <>
            <div className="hidden overflow-hidden rounded-lg border border-border bg-card sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Üretim</TableHead>
                    <TableHead className="hidden sm:table-cell">Ürün</TableHead>
                    <TableHead className="hidden text-right md:table-cell">
                      Adet
                    </TableHead>
                    <TableHead>Termin</TableHead>
                    <TableHead>Durum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="flex flex-col gap-3 sm:hidden">
              {jobs.map((job) => (
                <li key={job.id}>
                  <Link
                    to={`/uretim/${job.id}`}
                    className="block rounded-lg border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="mono text-sm font-semibold">{job.code}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {job.productName}
                        </p>
                      </div>
                      <StatusChip tone={PRODUCTION_STATUS_TONE[job.status]}>
                        {PRODUCTION_STATUS_LABELS[job.status]}
                      </StatusChip>
                    </div>
                    <Meter value={job.progress} className="mt-3" />
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span>
                        {formatQuantity(job.quantity)}{' '}
                        {PRODUCTION_UNIT_LABELS[job.unit]}
                      </span>
                      <span
                        className={cn(
                          'mono',
                          isOverdue(job.dueDate, job.status) &&
                            'font-semibold text-destructive',
                        )}
                      >
                        {formatDateTr(job.dueDate)}
                      </span>
                    </div>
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

      <NewProductionDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function JobRow({ job }: { job: ProductionJob }) {
  const navigate = useNavigate()
  const overdue = isOverdue(job.dueDate, job.status)
  return (
    <TableRow clickable onClick={() => navigate(`/uretim/${job.id}`)}>
      <TableCell>
        <Link
          to={`/uretim/${job.id}`}
          className="mono font-semibold text-brand-dark hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          {job.code}
        </Link>
        <Meter value={job.progress} className="mt-1.5 max-w-36" />
      </TableCell>
      <TableCell className="hidden sm:table-cell">{job.productName}</TableCell>
      <TableCell className="mono hidden text-right md:table-cell">
        {formatQuantity(job.quantity)}
      </TableCell>
      <TableCell
        className={cn('mono', overdue && 'font-semibold text-destructive')}
      >
        {formatDateTr(job.dueDate)}
      </TableCell>
      <TableCell>
        <StatusChip tone={PRODUCTION_STATUS_TONE[job.status]}>
          {PRODUCTION_STATUS_LABELS[job.status]}
        </StatusChip>
      </TableCell>
    </TableRow>
  )
}
