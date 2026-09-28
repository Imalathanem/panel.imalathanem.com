import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AddTransactionDialog } from '@/components/accounts/AddTransactionDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import {
  ACCOUNT_TONE_LABELS,
  accountTone,
  accountToneToChip,
  formatDateTimeTr,
  formatAccountBalance,
} from '@/lib/accounts'
import { canManageAccounts } from '@/lib/permissions'
import { accountsService } from '@/services/accounts.service'

interface WorkOrderAccountingPanelProps {
  customerId: string | null
}

/**
 * İş emri detayında bağlı carinin tam muhasebe paneli:
 * bakiye, tüm hareketler ve (yetki varsa) hareket ekleme.
 */
export function WorkOrderAccountingPanel({
  customerId,
}: WorkOrderAccountingPanelProps) {
  const { profile } = useAuth()
  const [txnOpen, setTxnOpen] = useState(false)
  const canManage = canManageAccounts(profile?.user.role)

  // Cari bakiyesi saha ekibine (usta, sofor) kapali; sunucu da 403 doner.
  const detailQuery = useQuery({
    queryKey: ['accounts', 'detail', customerId],
    queryFn: () => accountsService.getById(customerId!),
    enabled: Boolean(customerId) && canManage,
  })

  if (!canManage) {
    return null
  }

  if (!customerId) {
    return (
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="mb-2 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Muhasebe
        </h2>
        <p className="text-sm text-muted-foreground">
          Muhasebe için cari müşteri seçin.
        </p>
      </section>
    )
  }

  if (detailQuery.isPending) {
    return (
      <section className="rounded-lg border border-border bg-card p-5">
        <Skeleton className="mb-4 h-4 w-24" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-24 w-full" />
      </section>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="mb-2 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Muhasebe
        </h2>
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(detailQuery.error)}
        </p>
      </section>
    )
  }

  const account = detailQuery.data
  const tone = accountTone(account)

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Muhasebe
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <Link
              to={`/cari/${account.id}`}
              className="mono font-semibold hover:underline"
            >
              {account.code}
            </Link>
            <span className="text-muted-foreground">{account.name}</span>
            <StatusChip tone={accountToneToChip(tone)}>
              {ACCOUNT_TONE_LABELS[tone]}
            </StatusChip>
          </p>
        </div>
        {canManage ? (
          <Button type="button" size="sm" onClick={() => setTxnOpen(true)}>
            Hareket ekle
          </Button>
        ) : null}
      </div>

      <p className="mono text-3xl font-semibold tracking-tight">
        {formatAccountBalance(account)}
      </p>

      <h3 className="mt-5 mb-3 text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        Hareketler
      </h3>
      {account.transactions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz hareket yok.</p>
      ) : (
        <ul className="space-y-3">
          {account.transactions.map((t) => (
            <li
              key={t.id}
              className="border-b border-border/60 pb-3 last:border-0 last:pb-0"
            >
              <p className="text-sm">{t.message}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t.actorName} ·{' '}
                <span className="mono">{formatDateTimeTr(t.at)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      <AddTransactionDialog
        open={txnOpen}
        onOpenChange={setTxnOpen}
        accountId={account.id}
        currency={account.currency}
      />
    </section>
  )
}
