import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { DetailActions } from '@/components/DetailActions'
import { EntityAuditTrail } from '@/components/audit/EntityAuditTrail'
import { FileAttachments } from '@/components/files/FileAttachments'
import { PageHeader } from '@/components/PageHeader'
import { AddNoteForm } from '@/components/work-orders/AddNoteForm'
import { QuoteSection } from '@/components/work-orders/QuoteSection'
import { EditWorkOrderDialog } from '@/components/work-orders/EditWorkOrderDialog'
import { ProcessRail } from '@/components/process/ProcessRail'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Meter } from '@/components/ui/meter'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import {
  canAdvanceWorkOrder,
  canCreateWorkOrder,
  canManageQuotes,
  canManageTeam,
} from '@/lib/permissions'
import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  deriveStepPosition,
  formatDateTimeTr,
  formatDateTr,
  formatQuantity,
  isOverdue,
  nextStatus,
  NEXT_STATUS_ACTION_LABELS,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_UNIT_LABELS,
} from '@/lib/work-order'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

export function WorkOrderDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const processSteps = profile?.organization.processSteps ?? []

  const detailQuery = useQuery({
    queryKey: ['work-orders', 'detail', id],
    queryFn: () => workOrdersService.getById(id),
    enabled: Boolean(id),
  })

  const advanceMutation = useMutation({
    mutationFn: (status: NonNullable<ReturnType<typeof nextStatus>>) =>
      workOrdersService.updateStatus(id, status),
    onSuccess: (updated) => {
      queryClient.setQueryData(['work-orders', 'detail', id], updated)
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
      toast.success(`Durum: ${WORK_ORDER_STATUS_LABELS[updated.status]}`)
    },
  })

  if (detailQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <EmptyState
        title="İş emri bulunamadı"
        description={getApiErrorMessage(detailQuery.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/is-emirleri">İş emirlerine dön</Link>
          </Button>
        }
      />
    )
  }

  return (
    <DetailBody
      order={detailQuery.data}
      processSteps={processSteps}
      canEdit={canCreateWorkOrder(profile?.user.role)}
      canManageQuotes={canManageQuotes(profile?.user.role)}
      canDelete={canManageTeam(profile?.user.role)}
      canAdvance={canAdvanceWorkOrder(profile?.user.role)}
      advancing={advanceMutation.isPending}
      onAdvance={() => {
        const next = nextStatus(detailQuery.data.status)
        if (next) advanceMutation.mutate(next)
      }}
    />
  )
}

function DetailBody({
  order,
  processSteps,
  canEdit,
  canManageQuotes: canQuote,
  canDelete,
  canAdvance,
  advancing,
  onAdvance,
}: {
  order: WorkOrder
  processSteps: ProcessStep[]
  canEdit: boolean
  canManageQuotes: boolean
  canDelete: boolean
  canAdvance: boolean
  advancing: boolean
  onAdvance: () => void
}) {
  const [editOpen, setEditOpen] = useState(false)
  const upcoming = nextStatus(order.status)
  const overdue = isOverdue(order.dueDate, order.status)
  const position = deriveStepPosition(
    processSteps,
    order.status,
    order.progress,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            to="/is-emirleri"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            İş emirleri
          </Link>
        }
        title={
          <span className="mono flex flex-wrap items-center gap-3">
            {order.code}
            <StatusChip tone={STATUS_TONE[order.status]}>
              {WORK_ORDER_STATUS_LABELS[order.status]}
            </StatusChip>
          </span>
        }
        description={`${order.customerName} · ${order.productName}`}
        actions={
          <DetailActions
            canEdit={canEdit}
            onEdit={() => setEditOpen(true)}
            canDelete={canDelete}
            onDelete={() => workOrdersService.remove(order.id)}
            backTo="/is-emirleri"
            invalidateKey="work-orders"
            confirmTitle="İş emrini sil"
            confirmDescription={`${order.code} silinecek. Bağlı üretim ve sevkiyat kayıtları kalır.`}
            primary={
              canAdvance && upcoming ? (
                <Button type="button" onClick={onAdvance} disabled={advancing}>
                  {advancing
                    ? 'Güncelleniyor...'
                    : (NEXT_STATUS_ACTION_LABELS[order.status] ?? 'İlerlet')}
                </Button>
              ) : null
            }
          />
        }
      />

      <EditWorkOrderDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        order={order}
      />

      <Meter value={order.progress} className="h-2" />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <DetailItem
              label="Müşteri"
              value={order.customerName}
              /* Cari karttan seçilmişse karta gider; serbest metin kayıtlarda link yok. */
              href={order.customerId ? `/cari/${order.customerId}` : undefined}
            />
            <DetailItem
              label="Ürün"
              value={order.productName}
              /* Stoktan seçilmişse karta gider; serbest metin kayıtlarda link yok. */
              href={order.productId ? `/stok/${order.productId}` : undefined}
            />
            <DetailItem
              label="Miktar"
              value={`${formatQuantity(order.quantity)} ${WORK_ORDER_UNIT_LABELS[order.unit]}`}
              mono
            />
            <DetailItem
              label="Termin"
              value={formatDateTr(order.dueDate)}
              mono
              danger={overdue}
            />
            <DetailItem
              label="Sorumlu"
              value={order.assigneeName ?? 'Atanmadı'}
            />
            <DetailItem
              label="Oluşturulma"
              value={formatDateTimeTr(order.createdAt)}
              mono
            />
            {order.note ? (
              <div className="sm:col-span-2">
                <DetailItem label="Not" value={order.note} />
              </div>
            ) : null}
          </dl>
        </section>

        <div className="space-y-6">
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
              Süreç
            </h2>
            {processSteps.length > 0 ? (
              <div className="space-y-3">
                <ProcessRail
                  steps={processSteps}
                  currentStep={position.currentStep}
                  completedSteps={position.completedSteps}
                />
                <ul className="space-y-2">
                  {processSteps.map((step) => {
                    const done = position.completedSteps.includes(step)
                    const current = position.currentStep === step
                    return (
                      <li
                        key={step}
                        className={cn(
                          'rounded-md border px-3 py-2 text-sm',
                          current && 'border-primary bg-primary/5 font-semibold',
                          done &&
                            !current &&
                            'border-status-ok/30 text-muted-foreground',
                          !done &&
                            !current &&
                            'border-border text-muted-foreground',
                        )}
                      >
                        {PROCESS_STEP_LABELS[step]}
                        {current ? ' · devam ediyor' : null}
                        {done && !current ? ' · tamam' : null}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Süreç adımı tanımlı değil.
              </p>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
              Hareketler
            </h2>

            <AddNoteForm workOrderId={order.id} />

            <ul className="space-y-3">
              {order.activity.map((item) => (
                <li
                  key={item.id}
                  className="border-b border-border/60 pb-3 last:border-0 last:pb-0"
                >
                  <p className="text-sm">{item.message}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.actorName}
                    {' · '}
                    <span className="mono">{formatDateTimeTr(item.at)}</span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <QuoteSection order={order} canManage={canQuote} />

      <FileAttachments
        ownerEntity="work_order"
        ownerId={order.id}
        canManage={canEdit}
      />

      <EntityAuditTrail entity="work_order" entityId={order.id} />
    </div>
  )
}

function DetailItem({
  label,
  value,
  mono,
  danger,
  href,
}: {
  label: string
  value: string
  mono?: boolean
  danger?: boolean
  href?: string
}) {
  const className = cn(
    'mt-0.5 text-sm font-medium',
    mono && 'mono',
    danger && 'text-destructive',
  )

  return (
    <div>
      <dt className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className={className}>
        {href ? (
          <Link to={href} className="text-brand-dark hover:underline">
            {value}
          </Link>
        ) : (
          value
        )}
      </dd>
    </div>
  )
}
