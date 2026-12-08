import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DetailActions } from '@/components/DetailActions'
import { EntityAuditTrail } from '@/components/audit/EntityAuditTrail'
import { FileAttachments } from '@/components/files/FileAttachments'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { InvoiceStatusChip } from '@/components/accounting/InvoiceStatusChip'
import { PaymentDialog } from '@/components/accounting/PaymentDialog'
import { PageHeader } from '@/components/PageHeader'
import { EditAccountDialog } from '@/components/accounts/EditAccountDialog'
import { AddTransactionDialog } from '@/components/accounts/AddTransactionDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { canManageAccounts, canManageTeam } from '@/lib/permissions'
import {
  ACCOUNT_TONE_LABELS,
  ACCOUNT_TYPE_LABELS,
  CURRENCY_LABELS,
  accountTone,
  accountToneToChip,
  formatAccountBalance,
  formatDateTimeTr,
} from '@/lib/accounts'
import { isIssued } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { invoicesService } from '@/services/invoices.service'
import { accountsService } from '@/services/accounts.service'
import { workOrdersService } from '@/services/work-orders.service'
import {
  formatDateTr,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'

export function AccountDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const [txnOpen, setTxnOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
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
  const isSupplier = item.type === 'tedarikci'
  const tone = accountTone(item)

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        breadcrumb={
          <Link
            to="/cari"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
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
          <DetailActions
            canEdit={canManage}
            onEdit={() => setEditOpen(true)}
            canDelete={canManageTeam(profile?.user.role)}
            onDelete={() => accountsService.remove(item.id)}
            backTo="/cari"
            invalidateKey="accounts"
            confirmTitle="Cariyi sil"
            confirmDescription={`${item.name} silinecek. Geçmiş iş emirleri ve hareketler kayıtta kalır.`}
            primary={
              canManage ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTxnOpen(true)}
                  >
                    Elle düzeltme
                  </Button>
                  <Button type="button" variant="outline" asChild>
                    <Link
                      to={`/cari/faturalar/yeni?${new URLSearchParams({
                        customerId: item.id,
                        customerName: item.name,
                        ...(isSupplier ? { direction: 'alis' } : {}),
                      })}`}
                    >
                      {isSupplier ? 'Alış faturası gir' : 'Fatura kes'}
                    </Link>
                  </Button>
                  <Button type="button" onClick={() => setPayOpen(true)}>
                    {isSupplier ? 'Ödeme yap' : 'Tahsilat al'}
                  </Button>
                </>
              ) : null
            }
          />
        }
      />

      <p className="mono text-3xl font-semibold tracking-tight">
        {formatAccountBalance(item)}
      </p>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label="Tip" value={ACCOUNT_TYPE_LABELS[item.type]} />
            <Item label="Para birimi" value={CURRENCY_LABELS[item.currency]} />
            <Item label="Telefon" value={item.phone} mono />
            <Item label="Şehir" value={item.city} />
            <Item label="VKN / TC kimlik no" value={item.taxNumber} mono />
            <div className="sm:col-span-2">
              <Item label="Adres" value={item.address} />
            </div>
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

      {canManage ? <OpenInvoices customerId={item.id} /> : null}

      {item.type === 'musteri' ? (
        <CustomerWorkOrders customerId={item.id} />
      ) : null}

      <FileAttachments
        ownerEntity="customer"
        ownerId={item.id}
        canManage={canManage}
      />

      <EntityAuditTrail entity="customer" entityId={item.id} />

      <EditAccountDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        account={item}
      />

      <AddTransactionDialog
        open={txnOpen}
        onOpenChange={setTxnOpen}
        accountId={item.id}
        currency={item.currency}
      />
      <PaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        direction={isSupplier ? 'odeme' : 'tahsilat'}
        customer={{ id: item.id, name: item.name }}
      />
    </div>
  )
}

/** Kesilmis ve kalan tutari olan faturalar. */
function OpenInvoices({ customerId }: { customerId: string }) {
  const query = useQuery({
    queryKey: ['invoices', 'list', { customerId, pageSize: 50 }],
    queryFn: () => invoicesService.list({ customerId, pageSize: 50 }),
  })
  const open = (query.data?.items ?? []).filter(
    (invoice) => isIssued(invoice.status) && invoice.remaining > 0,
  )

  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
        Açık faturalar
      </h2>
      {query.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : open.length === 0 ? (
        <p className="text-sm text-muted-foreground">Açık fatura yok.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {open.map((invoice) => (
            <li key={invoice.id}>
              <Link
                to={`/cari/faturalar/${invoice.id}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm hover:bg-muted/40"
              >
                <span className="mono font-medium">{invoice.number}</span>
                <span
                  className={cn(
                    'text-muted-foreground',
                    invoice.overdue && 'text-destructive',
                  )}
                >
                  Vade{' '}
                  {invoice.dueDate
                    ? new Date(invoice.dueDate).toLocaleDateString('tr-TR')
                    : '—'}
                </span>
                <span className="mono">
                  {formatKurus(invoice.remaining, invoice.currency)}
                </span>
                <InvoiceStatusChip invoice={invoice} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Bu carinin iş emirleri. Aynı müşteriye açılan tüm işler tek yerde görünür. */
function CustomerWorkOrders({ customerId }: { customerId: string }) {
  // Zarf onbellekte kalir, bilesene yalnizca items verilir; iyimser ekleme
  // bu sorguyu da onek uzerinden guncelledigi icin sekil ayni olmali.
  const ordersQuery = useQuery({
    queryKey: ['work-orders', 'list', { customerId }],
    queryFn: () => workOrdersService.list({ customerId }),
    select: (page) => page.items,
  })

  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
        İş emirleri
      </h2>

      {ordersQuery.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : ordersQuery.isError ? (
        <p className="text-sm text-destructive">
          {getApiErrorMessage(ordersQuery.error)}
        </p>
      ) : ordersQuery.data.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Bu müşteriye ait iş emri yok"
          description="İş emirleri sayfasından bu müşteriyi seçerek ilk işi açabilirsiniz."
          action={
            <Button variant="outline" asChild>
              <Link to="/is-emirleri">İş emirleri</Link>
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border/60">
          {ordersQuery.data.map((order) => (
            <li key={order.id}>
              <Link
                to={`/is-emirleri/${order.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-accent/40"
              >
                <div className="min-w-0">
                  <p className="mono text-sm font-semibold text-brand-dark">
                    {order.code}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {order.title || order.productName || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'mono text-xs',
                      isOverdue(order.dueDate, order.status)
                        ? 'font-semibold text-destructive'
                        : 'text-muted-foreground',
                    )}
                  >
                    {formatDateTr(order.dueDate)}
                  </span>
                  <StatusChip tone={STATUS_TONE[order.status]}>
                    {WORK_ORDER_STATUS_LABELS[order.status]}
                  </StatusChip>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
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
      {/* Alanlarin cogu opsiyonel: bos deger tire ile ve soluk gosterilir. */}
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium',
          mono && value && 'mono',
          !value && 'text-muted-foreground',
        )}
      >
        {value || '—'}
      </dd>
    </div>
  )
}
