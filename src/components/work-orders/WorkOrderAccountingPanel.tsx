import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { InvoiceStatusChip } from '@/components/accounting/InvoiceStatusChip'
import { PaymentDialog } from '@/components/accounting/PaymentDialog'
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
import { isIssued } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { canManageAccounts, canViewAccounts } from '@/lib/permissions'
import { accountsService } from '@/services/accounts.service'
import { invoicesService } from '@/services/invoices.service'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrderCollection } from '@/types/work-order.types'
import type { Invoice } from '@/types/invoice.types'

interface WorkOrderAccountingPanelProps {
  customerId: string | null
  workOrderId: string
  /** İş emri kapalı; tahsilat sonradan eksilirse uyarı gösterilir. */
  completed?: boolean
}

/**
 * İş emri detayında bağlı carinin tam muhasebe paneli:
 * bakiye, bu işin faturaları ve tüm hareketler. Elle düzeltme cari detayında.
 */
export function WorkOrderAccountingPanel({
  customerId,
  workOrderId,
  completed = false,
}: WorkOrderAccountingPanelProps) {
  const { profile } = useAuth()
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null)
  const canManage = canManageAccounts(profile?.user)
  const canRead = canViewAccounts(profile?.user)

  // Cari bakiyesi saha ekibine (usta, sofor) kapali; sunucu da 403 doner.
  const detailQuery = useQuery({
    queryKey: ['accounts', 'detail', customerId],
    queryFn: () => accountsService.getById(customerId!),
    enabled: Boolean(customerId) && canRead,
  })
  const invoicesQuery = useQuery({
    queryKey: ['invoices', 'list', { workOrderId }],
    queryFn: () => invoicesService.list({ workOrderId }),
    enabled: Boolean(customerId) && canRead,
  })

  // 'invoices' öneki: tahsilat ve fatura işlemleri bu anahtarı zaten yeniler.
  const collectionQuery = useQuery({
    queryKey: ['invoices', 'work-order-collection', workOrderId],
    queryFn: () => workOrdersService.getCollection(workOrderId),
    enabled: Boolean(customerId) && canRead,
  })

  if (!canRead) {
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
      </div>

      <p className="mono text-3xl font-semibold tracking-tight">
        {formatAccountBalance(account)}
      </p>

      {collectionQuery.data ? (
        <CollectionSummary
          collection={collectionQuery.data}
          completed={completed}
        />
      ) : null}

      <WorkOrderInvoices
        invoices={invoicesQuery.data?.items}
        newInvoiceHref={`/cari/faturalar/yeni?${new URLSearchParams({
          workOrderId,
          customerId: account.id,
          customerName: account.name,
        })}`}
        onPay={canManage ? setPayInvoice : undefined}
      />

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

      <PaymentDialog
        open={payInvoice !== null}
        onOpenChange={(open) => {
          if (!open) setPayInvoice(null)
        }}
        direction={payInvoice?.direction === 'alis' ? 'odeme' : 'tahsilat'}
        customer={{ id: account.id, name: account.name }}
        invoiceId={payInvoice?.id}
      />
    </section>
  )
}

function WorkOrderInvoices({
  invoices,
  newInvoiceHref,
  onPay,
}: {
  invoices: Invoice[] | undefined
  newInvoiceHref: string
  onPay?: (invoice: Invoice) => void
}) {
  if (!invoices) return <Skeleton className="mt-5 h-12 w-full" />
  const draft = invoices.find((invoice) => invoice.status === 'taslak')

  return (
    <>
      <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Faturalar
        </h3>
        {draft && onPay ? (
          <Button size="sm" asChild>
            <Link to={`/cari/faturalar/${draft.id}/duzenle`}>
              Faturayı gözden geçir ve kes
            </Link>
          </Button>
        ) : onPay && invoices.length === 0 ? (
          <Button size="sm" variant="outline" asChild>
            <Link to={newInvoiceHref}>Fatura kes</Link>
          </Button>
        ) : null}
      </div>
      {invoices.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz fatura yok.</p>
      ) : (
        <ul className="space-y-2">
          {invoices.map((invoice) => (
            <li
              key={invoice.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <Link
                to={`/cari/faturalar/${invoice.id}`}
                className="mono font-medium hover:underline"
              >
                {invoice.number ?? 'Taslak'}
              </Link>
              <span className="mono">
                {formatKurus(invoice.totals.payable, invoice.currency)}
              </span>
              <InvoiceStatusChip invoice={invoice} />
              {onPay && isIssued(invoice.status) && invoice.remaining > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onPay(invoice)}
                >
                  {invoice.direction === 'alis' ? 'Ödeme yap' : 'Tahsilat al'}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CollectionSummary({
  collection,
  completed,
}: {
  collection: WorkOrderCollection
  completed: boolean
}) {
  return (
    <div className="mt-4 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Tahsilat
        </h3>
        <StatusChip tone={collection.complete ? 'ok' : 'wait'}>
          {collection.complete ? 'Tamamlandı' : 'Bekliyor'}
        </StatusChip>
      </div>
      <p className="mono mt-2 text-sm">
        {formatKurus(collection.collected)} / {formatKurus(collection.expected)}
      </p>
      {completed && !collection.complete ? (
        <p className="mt-1 text-xs font-medium text-destructive">
          İş emri kapalı ama tahsilat eksik; tahsilat iptal edilmiş olabilir.
        </p>
      ) : collection.invoiceCount === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Tahsilat için önce faturayı kesin. İş emri tam tahsilat olmadan
          tamamlanamaz.
        </p>
      ) : !collection.complete ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Kalan {formatKurus(collection.remaining)}. İş emri tam tahsilat
          olmadan tamamlanamaz.
        </p>
      ) : null}
    </div>
  )
}
