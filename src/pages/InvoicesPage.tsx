import { useAuth } from '@/hooks/useAuth'
import { canManageAccounts } from '@/lib/permissions'
import { useQuery } from '@tanstack/react-query'
import { FileText, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { InvoiceStatusChip } from '@/components/accounting/InvoiceStatusChip'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { invoicesService } from '@/services/invoices.service'
import type {
  Invoice,
  InvoiceDirection,
  InvoiceListParams,
  InvoiceStatus,
  PaymentStatus,
} from '@/types/invoice.types'

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'

export function InvoicesPage() {
  const { profile } = useAuth()
  const canManage = canManageAccounts(profile?.user)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebouncedValue(search, 250)

  const direction = (searchParams.get('direction') ?? '') as
    InvoiceDirection | ''
  const paymentStatus = (searchParams.get('paymentStatus') ?? '') as
    PaymentStatus | 'gecikmis' | ''
  const status = (searchParams.get('status') ?? '') as InvoiceStatus | ''
  const page = Number(searchParams.get('page') ?? 1)

  // Filtreler URL'de: geri tusu ve paylasilan baglanti ayni listeyi acar.
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const params = useMemo<InvoiceListParams>(
    () => ({
      page,
      direction: direction || undefined,
      paymentStatus: paymentStatus || undefined,
      status: status || undefined,
      search: debouncedSearch.trim() || undefined,
    }),
    [page, direction, paymentStatus, status, debouncedSearch],
  )

  const listQuery = useQuery({
    queryKey: ['invoices', 'list', params],
    queryFn: () => invoicesService.list(params),
  })

  const hasFilters = Boolean(
    direction || paymentStatus || status || debouncedSearch.trim(),
  )

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        title="Faturalar"
        description="Kestiğiniz ve aldığınız faturalar, ödeme durumlarıyla."
        actions={
          canManage ? (
            <>
              <Button asChild variant="outline">
                <Link to="/cari/faturalar/yeni?direction=alis">
                  Alış faturası gir
                </Link>
              </Button>
              <Button asChild>
                <Link to="/cari/faturalar/yeni">
                  <Plus className="mr-1.5 size-4" aria-hidden="true" />
                  Yeni satış faturası
                </Link>
              </Button>
            </>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Fatura no, cari ara…"
            aria-label="Fatura ara"
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Yön"
          value={direction}
          onChange={(event) => setFilter('direction', event.target.value)}
          className="w-36"
        >
          <option value="">Satış + alış</option>
          <option value="satis">Satış</option>
          <option value="alis">Alış</option>
        </Select>
        <Select
          aria-label="Ödeme durumu"
          value={paymentStatus}
          onChange={(event) => setFilter('paymentStatus', event.target.value)}
          className="w-40"
        >
          <option value="">Tüm ödemeler</option>
          <option value="odenmedi">Ödenmedi</option>
          <option value="kismi">Kısmi</option>
          <option value="odendi">Ödendi</option>
          <option value="gecikmis">Gecikmiş</option>
        </Select>
        <Select
          aria-label="Durum"
          value={status}
          onChange={(event) => setFilter('status', event.target.value)}
          className="w-36"
        >
          <option value="">Tüm durumlar</option>
          <option value="taslak">Taslak</option>
          <option value="kesildi">Kesildi</option>
          <option value="iptal">İptal</option>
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
        isEmpty={(data) => data.items.length === 0}
        empty={
          <EmptyState
            icon={FileText}
            title={hasFilters ? 'Filtreye uyan fatura yok' : 'Henüz fatura yok'}
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setSearchParams({}, { replace: true })
                  }}
                >
                  Filtreleri temizle
                </Button>
              ) : canManage ? (
                <Button asChild>
                  <Link to="/cari/faturalar/yeni">İlk faturayı kes</Link>
                </Button>
              ) : null
            }
          />
        }
      >
        {({ items }) => (
          <>
            <div className="hidden overflow-hidden rounded-lg border bg-card sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Cari</TableHead>
                    <TableHead>Tarih</TableHead>
                    <TableHead>Vade</TableHead>
                    <TableHead className="text-right">Tutar</TableHead>
                    <TableHead className="text-right">Kalan</TableHead>
                    <TableHead>Durum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((invoice) => (
                    <TableRow
                      key={invoice.id}
                      clickable
                      onClick={() => navigate(`/cari/faturalar/${invoice.id}`)}
                    >
                      <TableCell className="mono font-medium">
                        <Link
                          to={`/cari/faturalar/${invoice.id}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          {invoice.number ?? 'Taslak'}
                        </Link>
                        {invoice.direction === 'alis' ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            Alış
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>{invoice.party.name}</TableCell>
                      <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                      <TableCell
                        className={cn(invoice.overdue && 'text-destructive')}
                      >
                        {formatDate(invoice.dueDate)}
                      </TableCell>
                      <TableCell className="mono text-right">
                        {formatKurus(invoice.totals.payable, invoice.currency)}
                      </TableCell>
                      <TableCell className="mono text-right">
                        {invoice.status === 'iptal'
                          ? '—'
                          : formatKurus(invoice.remaining, invoice.currency)}
                      </TableCell>
                      <TableCell>
                        <InvoiceStatusChip invoice={invoice} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-2 sm:hidden">
              {items.map((invoice) => (
                <InvoiceCard key={invoice.id} invoice={invoice} />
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
          onPageChange={(next) => setFilter('page', String(next))}
        />
      ) : null}
    </div>
  )
}

function InvoiceCard({ invoice }: { invoice: Invoice }) {
  return (
    <li>
      <Link
        to={`/cari/faturalar/${invoice.id}`}
        className="block rounded-lg border bg-card p-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{invoice.party.name}</p>
            <p className="mono text-xs text-muted-foreground">
              {invoice.number ?? 'Taslak'} · {formatDate(invoice.issueDate)}
            </p>
          </div>
          <InvoiceStatusChip invoice={invoice} />
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted-foreground">
            Vade{' '}
            <span className={cn(invoice.overdue && 'text-destructive')}>
              {formatDate(invoice.dueDate)}
            </span>
          </span>
          <span className="mono font-medium">
            {formatKurus(invoice.totals.payable, invoice.currency)}
          </span>
        </div>
      </Link>
    </li>
  )
}
