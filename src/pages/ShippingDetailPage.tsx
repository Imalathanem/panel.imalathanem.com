import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { DetailActions } from '@/components/DetailActions'
import { EntityAuditTrail } from '@/components/audit/EntityAuditTrail'
import { FileAttachments } from '@/components/files/FileAttachments'
import { PageHeader } from '@/components/PageHeader'
import { EditShipmentDialog } from '@/components/shipping/EditShipmentDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { canAdvanceShipment, canCreateShipment, canManageTeam } from '@/lib/permissions'
import {
  formatDateTimeTr,
  formatDateTr,
  formatQuantity,
  isOverdue,
  nextShipmentStatus,
  NEXT_SHIPMENT_ACTION_LABELS,
  SHIPMENT_STATUS_LABELS,
  SHIPMENT_STATUS_TONE,
} from '@/lib/shipping'
import { cn } from '@/lib/utils'
import { shippingService } from '@/services/shipping.service'

export function ShippingDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['shipments', 'detail', id],
    queryFn: () => shippingService.getById(id),
    enabled: Boolean(id),
  })

  const advanceMutation = useMutation({
    mutationFn: (status: NonNullable<ReturnType<typeof nextShipmentStatus>>) =>
      shippingService.updateStatus(id, status),
    onSuccess: (updated) => {
      queryClient.setQueryData(['shipments', 'detail', id], updated)
      void queryClient.invalidateQueries({ queryKey: ['shipments', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['shipments', 'stats'] })
      toast.success(`Durum: ${SHIPMENT_STATUS_LABELS[updated.status]}`)
    },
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
        title="Sevkiyat bulunamadı"
        description={getApiErrorMessage(detailQuery.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/sevkiyat">Sevkiyata dön</Link>
          </Button>
        }
      />
    )
  }

  const item = detailQuery.data
  const upcoming = nextShipmentStatus(item.status)
  const canAdvance = canAdvanceShipment(profile?.user.role)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            to="/sevkiyat"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Sevkiyat
          </Link>
        }
        title={
          <span className="mono flex flex-wrap items-center gap-3">
            {item.code}
            <StatusChip tone={SHIPMENT_STATUS_TONE[item.status]}>
              {SHIPMENT_STATUS_LABELS[item.status]}
            </StatusChip>
          </span>
        }
        description={item.customerName}
        actions={
          <DetailActions
            canEdit={canCreateShipment(profile?.user.role)}
            onEdit={() => setEditOpen(true)}
            canDelete={canManageTeam(profile?.user.role)}
            onDelete={() => shippingService.remove(item.id)}
            backTo="/sevkiyat"
            invalidateKey="shipments"
            confirmTitle="Sevkiyatı sil"
            confirmDescription={`${item.code} silinecek. Bağlı iş emri etkilenmez.`}
            primary={
              canAdvance && upcoming ? (
                <Button
                  type="button"
                  disabled={advanceMutation.isPending}
                  onClick={() => advanceMutation.mutate(upcoming)}
                >
                  {advanceMutation.isPending
                    ? 'Güncelleniyor...'
                    : (NEXT_SHIPMENT_ACTION_LABELS[item.status] ?? 'İlerlet')}
                </Button>
              ) : null
            }
          />
        }
      />

      <FileAttachments
        ownerEntity="shipment"
        ownerId={item.id}
        canManage={canCreateShipment(profile?.user.role)}
      />

      <EntityAuditTrail entity="shipment" entityId={item.id} />

      <EditShipmentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        shipment={item}
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item
              label="Müşteri"
              value={item.customerName}
              href={item.customerId ? `/cari/${item.customerId}` : undefined}
            />
            <Item
              label="Paket"
              value={formatQuantity(item.packageCount)}
              mono
            />
            <Item
              label="Termin"
              value={formatDateTr(item.dueDate)}
              mono
              danger={isOverdue(item.dueDate, item.status)}
            />
            <Item label="Plaka" value={item.vehiclePlate ?? '—'} mono />
            <Item label="Şoför" value={item.driverName ?? 'Atanmadı'} />
            <Item
              label="İş emri"
              value={item.workOrderCode ?? '—'}
              mono
              href={
                item.workOrderId ? `/is-emirleri/${item.workOrderId}` : undefined
              }
            />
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
            {item.activity.map((a) => (
              <li
                key={a.id}
                className="border-b border-border/60 pb-3 last:border-0"
              >
                <p className="text-sm">{a.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {a.actorName} ·{' '}
                  <span className="mono">{formatDateTimeTr(a.at)}</span>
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
