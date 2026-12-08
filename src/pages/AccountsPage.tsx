import { useQuery } from '@tanstack/react-query'
import { Plus, Search, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/ui/pagination'
import { QueryState } from '@/components/QueryState'
import { NewAccountDialog } from '@/components/accounts/NewAccountDialog'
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
import { canManageAccounts } from '@/lib/permissions'
import {
  ACCOUNT_TONE_LABELS,
  ACCOUNT_TYPE_LABELS,
  accountTone,
  accountToneToChip,
  formatAccountBalance,
} from '@/lib/accounts'
import { cn } from '@/lib/utils'
import { accountsService } from '@/services/accounts.service'
import type {
  AccountParty,
  AccountSort,
  AccountTone,
} from '@/types/account.types'

type ToneFilter = AccountTone | 'hepsi'

export function AccountsPage() {
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  const [tone, setTone] = useState<ToneFilter>('hepsi')
  const [sort, setSort] = useState<AccountSort>('yeni')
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
    queryKey: ['accounts', 'list', params],
    queryFn: () => accountsService.list(params),
  })

  const canManage = canManageAccounts(profile?.user.role)
  const hasFilters = tone !== 'hepsi' || debouncedSearch.trim().length > 0

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        title="Cari"
        description="Müşteri ve tedarikçi bakiyeleri."
        actions={
          canManage ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Yeni cari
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
            placeholder="Kod, unvan, şehir ara…"
            className="pl-9"
          />
        </div>
        <div className="hidden flex-wrap gap-2 sm:flex">
          {(
            [
              ['hepsi', 'Hepsi'],
              ['alacakli', 'Alacaklı'],
              ['borclu', 'Borçlu'],
              ['dengede', 'Dengede'],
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
          onChange={(e) => setSort(e.target.value as AccountSort)}
          className="sm:ml-auto sm:w-48"
        >
          <option value="yeni">Son güncellenen</option>
          <option value="ad">Ada göre</option>
          <option value="bakiye">Bakiyeye göre</option>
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
            icon={Wallet}
            title={hasFilters ? 'Filtreye uyan cari yok' : 'Henüz cari yok'}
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
                <Button onClick={() => setDialogOpen(true)}>Yeni cari</Button>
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
                  <TableHead>Cari</TableHead>
                  <TableHead className="hidden sm:table-cell">Tip</TableHead>
                  <TableHead className="hidden md:table-cell">Şehir</TableHead>
                  <TableHead className="text-right">Bakiye</TableHead>
                  <TableHead>Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => (
                  <AccountRow key={item.id} item={item} />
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

      <NewAccountDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function AccountRow({ item }: { item: AccountParty }) {
  const navigate = useNavigate()
  const tone = accountTone(item)
  return (
    <TableRow clickable onClick={() => navigate(`/cari/${item.id}`)}>
      <TableCell>
        <Link
          to={`/cari/${item.id}`}
          className="mono font-semibold text-brand-dark hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {item.code}
        </Link>
        <p className="text-sm text-muted-foreground">{item.name}</p>
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        {ACCOUNT_TYPE_LABELS[item.type]}
      </TableCell>
      <TableCell className="hidden md:table-cell">{item.city}</TableCell>
      <TableCell className="mono text-right">
        {formatAccountBalance(item)}
      </TableCell>
      <TableCell>
        <StatusChip tone={accountToneToChip(tone)}>
          {ACCOUNT_TONE_LABELS[tone]}
        </StatusChip>
      </TableCell>
    </TableRow>
  )
}
