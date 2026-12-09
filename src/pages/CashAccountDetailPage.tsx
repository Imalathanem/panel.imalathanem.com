import { useAuth } from '@/hooks/useAuth'
import { canManageAccounts } from '@/lib/permissions'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { CashAccountDialog } from '@/components/accounting/CashAccountDialog'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CASH_ACCOUNT_KIND_LABELS, CASH_MOVEMENT_LABELS } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { cashAccountsService } from '@/services/cash-accounts.service'

export function CashAccountDetailPage() {
  const { profile } = useAuth()
  const canManage = canManageAccounts(profile?.user)
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [editOpen, setEditOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  // Tekil uc yok; arsivliler dahil listeden bulunur.
  const accountsQuery = useQuery({
    queryKey: ['cash-accounts', 'list', true],
    queryFn: () => cashAccountsService.list(true),
  })
  const movementsQuery = useQuery({
    queryKey: ['cash-accounts', 'movements', id, page],
    queryFn: () => cashAccountsService.movements(id, { page }),
    enabled: Boolean(id),
  })

  const archiveMutation = useMutation({
    mutationFn: () => cashAccountsService.archive(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cash-accounts'] })
      toast.success('Hesap arşivlendi')
      navigate('/cari/kasa')
    },
  })

  if (accountsQuery.isPending) {
    return (
      <div className="space-y-6">
        <AccountingTabs />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }
  const account = accountsQuery.data?.find((item) => item.id === id)
  if (!account) {
    return (
      <EmptyState
        title="Hesap bulunamadı"
        action={
          <Button variant="outline" asChild>
            <Link to="/cari/kasa">Kasa & Banka</Link>
          </Button>
        }
      />
    )
  }

  const hasBalance = account.balance !== 0

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        breadcrumb={
          <Link
            to="/cari/kasa"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Kasa & Banka
          </Link>
        }
        title={account.name}
        description={`${CASH_ACCOUNT_KIND_LABELS[account.kind]} · ${account.currency}${account.archived ? ' · arşivde' : ''}`}
        actions={
          account.archived || !canManage ? null : (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                Düzenle
              </Button>
              <Button
                variant="outline"
                disabled={hasBalance}
                title={
                  hasBalance
                    ? 'Bakiyesi sıfır olmayan hesap arşivlenemez; önce virmanla boşaltın.'
                    : undefined
                }
                onClick={() => setArchiveOpen(true)}
              >
                Arşivle
              </Button>
            </>
          )
        }
      />

      <p
        className={cn(
          'mono text-3xl font-semibold tracking-tight',
          account.balance < 0 && 'text-destructive',
        )}
      >
        {formatKurus(account.balance, account.currency)}
      </p>

      <QueryState
        query={movementsQuery}
        skeleton={<Skeleton className="h-48 w-full" />}
        isEmpty={(data) => data.items.length === 0}
        empty={<EmptyState title="Bu hesapta henüz hareket yok" />}
      >
        {({ items }) => (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Tür</TableHead>
                  <TableHead>Açıklama</TableHead>
                  <TableHead className="text-right">Giriş</TableHead>
                  <TableHead className="text-right">Çıkış</TableHead>
                  <TableHead>Kim</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((movement) => (
                  <TableRow
                    key={movement.id}
                    className={cn(
                      movement.status === 'reversed' &&
                        'text-muted-foreground line-through',
                    )}
                  >
                    <TableCell>
                      {new Date(movement.at).toLocaleDateString('tr-TR')}
                    </TableCell>
                    <TableCell>{CASH_MOVEMENT_LABELS[movement.type]}</TableCell>
                    <TableCell>{movement.note ?? ''}</TableCell>
                    <TableCell className="mono text-right">
                      {movement.amount > 0
                        ? formatKurus(movement.amount, account.currency)
                        : ''}
                    </TableCell>
                    <TableCell className="mono text-right">
                      {movement.amount < 0
                        ? formatKurus(-movement.amount, account.currency)
                        : ''}
                    </TableCell>
                    <TableCell>{movement.actorName}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </QueryState>

      {movementsQuery.data ? (
        <Pagination
          page={movementsQuery.data.page}
          pageSize={movementsQuery.data.pageSize}
          total={movementsQuery.data.total}
          onPageChange={setPage}
        />
      ) : null}

      <CashAccountDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        account={account}
      />
      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Hesap arşivlensin mi?"
        description="Arşivdeki hesap seçim listelerinde görünmez; geçmiş hareketler kalır."
        confirmLabel="Arşivle"
        pending={archiveMutation.isPending}
        error={archiveMutation.error}
        onConfirm={() => archiveMutation.mutate()}
      />
    </div>
  )
}
