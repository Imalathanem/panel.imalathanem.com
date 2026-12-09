import { useQuery } from '@tanstack/react-query'
import { Package, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/ui/pagination'
import { QueryState } from '@/components/QueryState'
import { NewStockDialog } from '@/components/stock/NewStockDialog'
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
import { canManageStock } from '@/lib/permissions'
import {
  formatQuantity,
  STOCK_TONE_LABELS,
  STOCK_UNIT_LABELS,
  stockTone,
  stockToneToChip,
} from '@/lib/stock'
import { cn } from '@/lib/utils'
import { stockService } from '@/services/stock.service'
import type { StockItem, StockSort, StockTone } from '@/types/stock.types'

type ToneFilter = StockTone | 'hepsi'

export function StockPage() {
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  const [tone, setTone] = useState<ToneFilter>('hepsi')
  const [sort, setSort] = useState<StockSort>('yeni')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 250)

  const params = useMemo(
    () => ({
      page,
      search: debouncedSearch || undefined,
      tone,
      sort,
    }),
    [debouncedSearch, tone, sort, page],
  )

  // Filtre degisince listenin ortasinda kalmamak icin basa don.
  // Render sirasinda duzeltme: effect ile setState cascading render yaratir.
  const filterKey = `${debouncedSearch}|${tone}|${sort}`
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
  }

  const listQuery = useQuery({
    queryKey: ['stock', 'list', params],
    queryFn: () => stockService.list(params),
  })

  const canManage = canManageStock(profile?.user)
  const hasFilters = tone !== 'hepsi' || debouncedSearch.trim().length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stok"
        description="Malzeme ve hammadde durumunu izleyin."
        actions={
          canManage ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Yeni stok
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kod, ad, SKU veya raf ara…"
            className="pl-9"
          />
        </div>
        <div className="hidden flex-wrap gap-2 sm:flex">
          {(
            [
              ['hepsi', 'Hepsi'],
              ['yeterli', 'Yeterli'],
              ['kritik', 'Kritik'],
              ['tukendi', 'Tükendi'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTone(value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold',
                tone === value
                  ? 'border-primary bg-primary/10 text-brand-dark'
                  : 'border-border text-muted-foreground hover:bg-accent/50',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Select
          value={sort}
          onChange={(e) => setSort(e.target.value as StockSort)}
          className="sm:ml-auto sm:w-48"
        >
          <option value="yeni">Son güncellenen</option>
          <option value="ad">Ada göre</option>
          <option value="miktar">Miktara göre</option>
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
            icon={Package}
            title={
              hasFilters ? 'Filtreye uyan stok yok' : 'Henüz stok kartı yok'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setTone('hepsi')
                  }}
                >
                  Filtreleri temizle
                </Button>
              ) : canManage ? (
                <Button onClick={() => setDialogOpen(true)}>Yeni stok</Button>
              ) : null
            }
          />
        }
      >
        {({ items: rows }) => (
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stok</TableHead>
                  <TableHead className="hidden sm:table-cell">SKU</TableHead>
                  <TableHead className="text-right">Miktar</TableHead>
                  <TableHead className="hidden md:table-cell">Raf</TableHead>
                  <TableHead>Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => (
                  <StockRow key={item.id} item={item} />
                ))}
              </TableBody>
            </Table>
          </div>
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

      <NewStockDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function StockRow({ item }: { item: StockItem }) {
  const navigate = useNavigate()
  const tone = stockTone(item)
  return (
    <TableRow clickable onClick={() => navigate(`/stok/${item.id}`)}>
      <TableCell>
        <Link
          to={`/stok/${item.id}`}
          className="mono font-semibold text-brand-dark hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {item.code}
        </Link>
        <p className="text-sm text-muted-foreground">{item.name}</p>
      </TableCell>
      <TableCell className="mono hidden sm:table-cell">{item.sku}</TableCell>
      <TableCell className="mono text-right">
        {formatQuantity(item.quantity)} {STOCK_UNIT_LABELS[item.unit]}
      </TableCell>
      <TableCell className="hidden md:table-cell">{item.location}</TableCell>
      <TableCell>
        <StatusChip tone={stockToneToChip(tone)}>
          {STOCK_TONE_LABELS[tone]}
        </StatusChip>
      </TableCell>
    </TableRow>
  )
}
