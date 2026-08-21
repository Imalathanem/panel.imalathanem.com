import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { AddTransactionDialog } from '@/components/accounts/AddTransactionDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { canManageAccounts } from '@/lib/permissions'
import {
  ACCOUNT_TONE_LABELS,
  ACCOUNT_TYPE_LABELS,
  accountTone,
  accountToneToChip,
  formatDateTimeTr,
  formatMoneyTr,
} from '@/lib/accounts'
import { cn } from '@/lib/utils'
import { accountsService } from '@/services/accounts.service'

export function AccountDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const [txnOpen, setTxnOpen] = useState(false)
  const canManage = canManageAccounts(profile?.user.role)

  const detailQuery = useQuery({
    queryKey: ['accounts', 'detail', id],
    queryFn: () => accountsService.getById(id),
    enabled: Boolean(id),
  })

  if (detailQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <EmptyState
        title="Cari hesap bulunamadı"
        description={getApiErrorMessage(detailQuery.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/cari">Cariye dön</Link>
          </Button>
        }
      />
    )
  }

  const item = detailQuery.data
  const tone = accountTone(item)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link to="/cari" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" />
            Cari
          </Link>
        }
        title={
          <span className="mono flex flex-wrap items-center gap-3">
            {item.code}
            <StatusChip tone={accountToneToChip(tone)}>
              {ACCOUNT_TONE_LABELS[tone]}
            </StatusChip>
          </span>
        }
        description={`${item.name} · ${ACCOUNT_TYPE_LABELS[item.type]}`}
        actions={
          canManage ? (
            <Button type="button" onClick={() => setTxnOpen(true)}>
              Hareket ekle
            </Button>
          ) : null
        }
      />

      <p className="mono text-3xl font-semibold tracking-tight">
        {formatMoneyTr(item.balance)}
      </p>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label="Tip" value={ACCOUNT_TYPE_LABELS[item.type]} />
            <Item label="Telefon" value={item.phone} mono />
            <Item label="Şehir" value={item.city} />
            {item.note ? (
              <div className="sm:col-span-2">
                <Item label="Not" value={item.note} />
              </div>
            ) : null}
          </dl>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Hareketler
          </h2>
          <ul className="space-y-3">
            {item.transactions.map((t) => (
              <li
                key={t.id}
                className="border-b border-border/60 pb-3 last:border-0"
              >
                <p className="text-sm">{t.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.actorName} ·{' '}
                  <span className="mono">{formatDateTimeTr(t.at)}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <AddTransactionDialog
        open={txnOpen}
        onOpenChange={setTxnOpen}
        accountId={item.id}
      />
    </div>
  )
}

function Item({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div>
      <dt className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className={cn('mt-0.5 text-sm font-medium', mono && 'mono')}>
        {value}
      </dd>
    </div>
  )
}
