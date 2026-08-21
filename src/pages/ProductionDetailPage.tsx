import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { DetailActions } from '@/components/DetailActions'
import { EntityAuditTrail } from '@/components/audit/EntityAuditTrail'
import { FileAttachments } from '@/components/files/FileAttachments'
import { PageHeader } from '@/components/PageHeader'
import { EditProductionDialog } from '@/components/production/EditProductionDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Meter } from '@/components/ui/meter'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { canAdvanceProduction, canCreateProduction, canManageTeam } from '@/lib/permissions'
import {
  formatDateTimeTr,
  formatDateTr,
  formatQuantity,
  isOverdue,
  nextProductionStatus,
  NEXT_PRODUCTION_ACTION_LABELS,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_TONE,
  PRODUCTION_UNIT_LABELS,
} from '@/lib/production'
import { cn } from '@/lib/utils'
import { productionService } from '@/services/production.service'
import type { ProductionJob } from '@/types/production.types'

export function ProductionDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const detailQuery = useQuery({
    queryKey: ['production', 'detail', id],
    queryFn: () => productionService.getById(id),
    enabled: Boolean(id),
  })

  const advanceMutation = useMutation({
    mutationFn: (status: NonNullable<ReturnType<typeof nextProductionStatus>>) =>
      productionService.updateStatus(id, status),
    onSuccess: (updated) => {
      queryClient.setQueryData(['production', 'detail', id], updated)
      void queryClient.invalidateQueries({ queryKey: ['production', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['production', 'stats'] })
      toast.success(`Durum: ${PRODUCTION_STATUS_LABELS[updated.status]}`)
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
        title="Üretim emri bulunamadı"
        description={getApiErrorMessage(detailQuery.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/uretim">Üretime dön</Link>
          </Button>
        }
      />
    )
  }

  return (
    <DetailBody
      job={detailQuery.data}
      canEdit={canCreateProduction(profile?.user.role)}
      canDelete={canManageTeam(profile?.user.role)}
      canAdvance={canAdvanceProduction(profile?.user.role)}
      advancing={advanceMutation.isPending}
      onAdvance={() => {
        const next = nextProductionStatus(detailQuery.data.status)
        if (next) advanceMutation.mutate(next)
      }}
    />
  )
}

function DetailBody({
  job,
  canEdit,
  canDelete,
  canAdvance,
  advancing,
  onAdvance,
}: {
  job: ProductionJob
  canEdit: boolean
  canDelete: boolean
  canAdvance: boolean
  advancing: boolean
  onAdvance: () => void
}) {
  const [editOpen, setEditOpen] = useState(false)
  const upcoming = nextProductionStatus(job.status)
  const overdue = isOverdue(job.dueDate, job.status)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            to="/uretim"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Üretim
          </Link>
        }
        title={
          <span className="mono flex flex-wrap items-center gap-3">
            {job.code}
            <StatusChip tone={PRODUCTION_STATUS_TONE[job.status]}>
              {PRODUCTION_STATUS_LABELS[job.status]}
            </StatusChip>
          </span>
        }
        description={job.productName}
        actions={
          <DetailActions
            canEdit={canEdit}
            onEdit={() => setEditOpen(true)}
            canDelete={canDelete}
            onDelete={() => productionService.remove(job.id)}
            backTo="/uretim"
            invalidateKey="production"
            confirmTitle="Üretim emrini sil"
            confirmDescription={`${job.code} silinecek. Bağlı iş emri etkilenmez.`}
            primary={
              canAdvance && upcoming ? (
                <Button type="button" onClick={onAdvance} disabled={advancing}>
                  {advancing
                    ? 'Güncelleniyor...'
                    : (NEXT_PRODUCTION_ACTION_LABELS[job.status] ?? 'İlerlet')}
                </Button>
              ) : null
            }
          />
        }
      />

      <FileAttachments
        ownerEntity="production"
        ownerId={job.id}
        canManage={canEdit}
      />

      <EntityAuditTrail entity="production" entityId={job.id} />

      <EditProductionDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        job={job}
      />

      <Meter value={job.progress} className="h-2" />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label="Ürün" value={job.productName} />
            <Item
              label="Miktar"
              value={`${formatQuantity(job.quantity)} ${PRODUCTION_UNIT_LABELS[job.unit]}`}
              mono
            />
            <Item
              label="Termin"
              value={formatDateTr(job.dueDate)}
              mono
              danger={overdue}
            />
            <Item label="Sorumlu" value={job.assigneeName ?? 'Atanmadı'} />
            <Item
              label="İş emri"
              value={job.workOrderCode ?? '—'}
              mono
              href={job.workOrderId ? `/is-emirleri/${job.workOrderId}` : undefined}
            />
            <Item
              label="Oluşturulma"
              value={formatDateTimeTr(job.createdAt)}
              mono
            />
            {job.note ? (
              <div className="sm:col-span-2">
                <Item label="Not" value={job.note} />
              </div>
            ) : null}
          </dl>
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Hareketler
          </h2>
          <ul className="space-y-3">
            {job.activity.map((item) => (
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
  )
}

function Item({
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
  return (
    <div>
      <dt className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium',
          mono && 'mono',
          danger && 'text-destructive',
        )}
      >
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
