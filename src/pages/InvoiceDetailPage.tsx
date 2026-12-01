import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Printer } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { InvoiceDocument } from '@/components/accounting/InvoiceDocument'
import { InvoiceStatusChip } from '@/components/accounting/InvoiceStatusChip'
import { PaymentDialog } from '@/components/accounting/PaymentDialog'
import { DetailActions } from '@/components/DetailActions'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { isIssued, PAYMENT_METHOD_LABELS } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { canManageAccounts } from '@/lib/permissions'
import { invoicesService } from '@/services/invoices.service'
import { paymentsService } from '@/services/payments.service'
import type { Invoice } from '@/types/invoice.types'

export function InvoiceDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const query = useQuery({
    queryKey: ['invoices', 'detail', id],
    queryFn: () => invoicesService.getById(id),
    enabled: Boolean(id),
  })

  if (query.isPending) {
    return (
      <div className="space-y-6">
        <AccountingTabs />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }
  if (query.isError || !query.data) {
    return (
      <EmptyState
        title="Fatura bulunamadı"
        description={getApiErrorMessage(query.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/cari/faturalar">Faturalara dön</Link>
          </Button>
        }
      />
    )
  }

  return (
    <InvoiceDetail
      invoice={query.data}
      canManage={canManageAccounts(profile?.user.role)}
      seller={profile?.organization.billing ?? null}
    />
  )
}

function InvoiceDetail({
  invoice,
  canManage,
  seller,
}: {
  invoice: Invoice
  canManage: boolean
  seller: Parameters<typeof InvoiceDocument>[0]['seller']
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [issueOpen, setIssueOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)

  const paymentsQuery = useQuery({
    queryKey: ['payments', 'list', { customerId: invoice.customerId }],
    queryFn: () =>
      paymentsService.list({ customerId: invoice.customerId, pageSize: 100 }),
    enabled: isIssued(invoice.status) || invoice.status === 'iptal',
  })
  const linkedPayments = (paymentsQuery.data?.items ?? []).flatMap((payment) =>
    payment.allocations
      .filter((allocation) => allocation.invoiceId === invoice.id)
      .map((allocation) => ({ payment, amount: allocation.amount })),
  )

  const onDone = (updated: Invoice, message: string) => {
    queryClient.setQueryData(['invoices', 'detail', invoice.id], updated)
    void queryClient.invalidateQueries({ queryKey: ['invoices'] })
    void queryClient.invalidateQueries({ queryKey: ['accounts'] })
    toast.success(message)
  }

  const issueMutation = useMutation({
    mutationFn: () => invoicesService.issue(invoice.id),
    onSuccess: (updated) => {
      setIssueOpen(false)
      onDone(updated, 'Fatura kesildi')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => invoicesService.cancel(invoice.id),
    onSuccess: (updated) => {
      setCancelOpen(false)
      onDone(updated, 'Fatura iptal edildi')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  const isDraft = invoice.status === 'taslak'
  const isSale = invoice.direction === 'satis'
  const printButton = (
    <Button variant="outline" asChild>
      <a
        href={`/cari/faturalar/${invoice.id}/yazdir`}
        target="_blank"
        rel="noreferrer"
      >
        <Printer className="mr-1.5 size-4" aria-hidden="true" />
        Yazdır
      </a>
    </Button>
  )

  let actions = null
  if (isDraft) {
    actions = (
      <DetailActions
        canEdit={canManage}
        onEdit={() => navigate(`/cari/faturalar/${invoice.id}/duzenle`)}
        canDelete={canManage}
        onDelete={() => invoicesService.remove(invoice.id)}
        backTo="/cari/faturalar"
        invalidateKey="invoices"
        confirmTitle="Taslağı sil"
        confirmDescription="Fatura taslağı silinecek."
        primary={
          canManage ? (
            <Button type="button" onClick={() => setIssueOpen(true)}>
              Kes
            </Button>
          ) : null
        }
      />
    )
  } else if (isIssued(invoice.status)) {
    actions = (
      <div className="flex flex-wrap gap-2">
        {canManage && invoice.remaining > 0 ? (
          <Button type="button" onClick={() => setPayOpen(true)}>
            {isSale ? 'Tahsilat al' : 'Ödeme yap'}
          </Button>
        ) : null}
        {printButton}
        {canManage ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setCancelOpen(true)}
          >
            İptal
          </Button>
        ) : null}
      </div>
    )
  } else if (invoice.status === 'iptal') {
    actions = printButton
  }

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        breadcrumb={
          <Link
            to="/cari/faturalar"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Faturalar
          </Link>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="mono">Fatura {invoice.number ?? 'taslağı'}</span>
            <InvoiceStatusChip invoice={invoice} />
          </span>
        }
        description={`${invoice.party.name} · ${isSale ? 'Satış' : 'Alış'}`}
        actions={actions}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="overflow-x-auto rounded-lg border">
          <InvoiceDocument invoice={invoice} seller={seller} />
        </div>

        <aside className="space-y-4">
          {invoice.status !== 'taslak' ? (
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-3 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
                Ödeme
              </h2>
              <dl className="space-y-1 text-sm">
                <Row
                  label="Ödenecek"
                  value={formatKurus(invoice.totals.payable, invoice.currency)}
                />
                <Row
                  label="Ödenen"
                  value={formatKurus(invoice.paidAmount, invoice.currency)}
                />
                <Row
                  label="Kalan"
                  value={formatKurus(invoice.remaining, invoice.currency)}
                  strong
                />
              </dl>
            </section>
          ) : null}

          {linkedPayments.length > 0 ? (
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-3 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
                Bu faturaya bağlı {isSale ? 'tahsilatlar' : 'ödemeler'}
              </h2>
              <ul className="space-y-2 text-sm">
                {linkedPayments.map(({ payment, amount }) => (
                  <li key={payment.id} className="flex justify-between gap-2">
                    <span>
                      {new Date(payment.date).toLocaleDateString('tr-TR')} ·{' '}
                      {PAYMENT_METHOD_LABELS[payment.method]}
                      {payment.status === 'reversed' ? ' (iptal)' : ''}
                    </span>
                    <span className="mono">
                      {formatKurus(amount, payment.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-1 rounded-lg border bg-card p-4 text-sm">
            <Link
              to={`/cari/${invoice.customerId}`}
              className="block underline-offset-4 hover:underline"
            >
              Cari: {invoice.party.name}
            </Link>
            {invoice.workOrderId ? (
              <Link
                to={`/is-emirleri/${invoice.workOrderId}`}
                className="block underline-offset-4 hover:underline"
              >
                İş emrine git
              </Link>
            ) : null}
          </section>
        </aside>
      </div>

      <PaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        direction={isSale ? 'tahsilat' : 'odeme'}
        customer={{ id: invoice.customerId, name: invoice.party.name }}
        invoiceId={invoice.id}
      />
      <ConfirmDialog
        open={issueOpen}
        onOpenChange={setIssueOpen}
        title="Fatura kesilsin mi?"
        description="Kesilen fatura düzenlenemez. Devam edilsin mi?"
        confirmLabel="Kes"
        pending={issueMutation.isPending}
        error={issueMutation.error}
        onConfirm={() => issueMutation.mutate()}
      />
      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Fatura iptal edilsin mi?"
        description="Fatura iptal edilecek ve cari bakiyeden düşülecek."
        confirmLabel="İptal et"
        pending={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
      />
    </div>
  )
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={`flex justify-between gap-4 ${strong ? 'font-semibold' : ''}`}
    >
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className="mono">{value}</dd>
    </div>
  )
}
