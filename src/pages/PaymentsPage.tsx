import { useAuth } from '@/hooks/useAuth'
import { canManageAccounts } from '@/lib/permissions'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HandCoins } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { AllocateDialog } from '@/components/accounting/AllocateDialog'
import { PaymentDialog } from '@/components/accounting/PaymentDialog'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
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
import { getApiErrorMessage } from '@/lib/api'
import { PAYMENT_METHOD_LABELS } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { cashAccountsService } from '@/services/cash-accounts.service'
import { paymentsService } from '@/services/payments.service'
import type {
  Payment,
  PaymentDirection,
  PaymentListParams,
} from '@/types/payment.types'

export function PaymentsPage() {
  const { profile } = useAuth()
  const canManage = canManageAccounts(profile?.user)
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [dialog, setDialog] = useState<PaymentDirection | null>(null)
  const [allocating, setAllocating] = useState<Payment | null>(null)
  const [cancelling, setCancelling] = useState<Payment | null>(null)

  const direction = (searchParams.get('direction') ?? '') as
    PaymentDirection | ''
  const accountId = searchParams.get('accountId') ?? ''
  const page = Number(searchParams.get('page') ?? 1)

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const params = useMemo<PaymentListParams>(
    () => ({
      page,
      direction: direction || undefined,
      accountId: accountId || undefined,
    }),
    [page, direction, accountId],
  )
  const listQuery = useQuery({
    queryKey: ['payments', 'list', params],
    queryFn: () => paymentsService.list(params),
  })
  // Arsivlenmis hesaplarin adlari da eski hareketlerde gorunsun.
  const accountsQuery = useQuery({
    queryKey: ['cash-accounts', 'list', true],
    queryFn: () => cashAccountsService.list(true),
  })
  const accountName = (id: string) =>
    accountsQuery.data?.find((account) => account.id === id)?.name ?? '—'

  const cancelMutation = useMutation({
    mutationFn: (id: string) => paymentsService.cancel(id),
    onSuccess: () => {
      for (const key of ['payments', 'invoices', 'accounts', 'cash-accounts']) {
        void queryClient.invalidateQueries({ queryKey: [key] })
      }
      toast.success('Kayıt iptal edildi')
      setCancelling(null)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        title="Tahsilat / Ödeme"
        description="Kasa ve bankaya giren, çıkan paralar."
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setDialog('odeme')}>
                Ödeme yap
              </Button>
              <Button onClick={() => setDialog('tahsilat')}>Tahsilat al</Button>
            </>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-3">
        <Select
          aria-label="Yön"
          value={direction}
          onChange={(event) => setFilter('direction', event.target.value)}
          className="w-40"
        >
          <option value="">Tahsilat + ödeme</option>
          <option value="tahsilat">Tahsilat</option>
          <option value="odeme">Ödeme</option>
        </Select>
        <Select
          aria-label="Hesap"
          value={accountId}
          onChange={(event) => setFilter('accountId', event.target.value)}
          className="w-44"
        >
          <option value="">Tüm hesaplar</option>
          {accountsQuery.data?.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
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
            icon={HandCoins}
            title="Henüz tahsilat ya da ödeme yok"
            action={
              canManage ? (
                <Button onClick={() => setDialog('tahsilat')}>
                  Tahsilat al
                </Button>
              ) : null
            }
          />
        }
      >
        {({ items }) => (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Cari</TableHead>
                  <TableHead>Hesap</TableHead>
                  <TableHead>Tür</TableHead>
                  <TableHead className="text-right">Tutar</TableHead>
                  <TableHead>Boşta</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((payment) => {
                  const reversed = payment.status === 'reversed'
                  return (
                    <TableRow
                      key={payment.id}
                      className={cn(
                        reversed && 'text-muted-foreground line-through',
                      )}
                    >
                      <TableCell>
                        {new Date(payment.date).toLocaleDateString('tr-TR')}
                      </TableCell>
                      <TableCell>
                        <Link
                          to={`/cari/${payment.customerId}`}
                          className="hover:underline"
                        >
                          {payment.customerName}
                        </Link>
                      </TableCell>
                      <TableCell>{accountName(payment.accountId)}</TableCell>
                      <TableCell>
                        {payment.direction === 'tahsilat'
                          ? 'Tahsilat'
                          : 'Ödeme'}{' '}
                        · {PAYMENT_METHOD_LABELS[payment.method]}
                      </TableCell>
                      <TableCell className="mono text-right">
                        {formatKurus(payment.amount, payment.currency)}
                      </TableCell>
                      <TableCell>
                        {!reversed && payment.unallocated > 0 ? (
                          <span className="flex flex-wrap items-center gap-2 text-sm">
                            Avans{' '}
                            {formatKurus(payment.unallocated, payment.currency)}
                            {canManage ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setAllocating(payment)}
                              >
                                Faturaya bağla
                              </Button>
                            ) : null}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        {reversed ? (
                          <span className="text-xs no-underline">İptal</span>
                        ) : canManage ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setCancelling(payment)}
                          >
                            İptal et
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  )
                })}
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
          onPageChange={(next) => setFilter('page', String(next))}
        />
      ) : null}

      <PaymentDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
        direction={dialog ?? 'tahsilat'}
      />
      <AllocateDialog
        payment={allocating}
        onOpenChange={(open) => {
          if (!open) setAllocating(null)
        }}
      />
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) setCancelling(null)
        }}
        title="Kayıt iptal edilsin mi?"
        description="Kasa ve cari hareketleri geri alınacak."
        confirmLabel="İptal et"
        pending={cancelMutation.isPending}
        onConfirm={() => {
          if (cancelling) cancelMutation.mutate(cancelling.id)
        }}
      />
    </div>
  )
}
