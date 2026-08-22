import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DetailActions } from '@/components/DetailActions'
import { EntityAuditTrail } from '@/components/audit/EntityAuditTrail'
import { FileAttachments } from '@/components/files/FileAttachments'
import { PageHeader } from '@/components/PageHeader'
import { EditStockDialog } from '@/components/stock/EditStockDialog'
import { AdjustStockDialog } from '@/components/stock/AdjustStockDialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { canManageStock, canManageTeam } from '@/lib/permissions'
import {
  formatDateTimeTr,
  formatQuantity,
  STOCK_TONE_LABELS,
  STOCK_UNIT_LABELS,
  stockTone,
  stockToneToChip,
} from '@/lib/stock'
import { cn } from '@/lib/utils'
import { stockService } from '@/services/stock.service'

export function StockDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const canManage = canManageStock(profile?.user.role)

  const detailQuery = useQuery({
    queryKey: ['stock', 'detail', id],
    queryFn: () => stockService.getById(id),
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
        title="Stok kartı bulunamadı"
        description={getApiErrorMessage(detailQuery.error)}
        action={
          <Button variant="outline" asChild>
            <Link to="/stok">Stoka dön</Link>
          </Button>
        }
      />
    )
  }

  const item = detailQuery.data
  const tone = stockTone(item)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link to="/stok" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" />
            Stok
          </Link>
        }
        title={
          <span className="mono flex flex-wrap items-center gap-3">
            {item.code}
            <StatusChip tone={stockToneToChip(tone)}>
              {STOCK_TONE_LABELS[tone]}
            </StatusChip>
          </span>
        }
        description={item.name}
        actions={
          <DetailActions
            canEdit={canManage}
            onEdit={() => setEditOpen(true)}
            canDelete={canManageTeam(profile?.user.role)}
            onDelete={() => stockService.remove(item.id)}
            backTo="/stok"
            invalidateKey="stock"
            confirmTitle="Stok kartını sil"
            confirmDescription={`${item.name} silinecek. Geçmiş hareketler kayıtta kalır.`}
            primary={
              canManage ? (
                <Button type="button" onClick={() => setAdjustOpen(true)}>
                  Stok hareketi
                </Button>
              ) : null
            }
          />
        }
      />

      <p className="mono text-3xl font-semibold tracking-tight">
        {formatQuantity(item.quantity)}{' '}
        <span className="text-lg text-muted-foreground">
          {STOCK_UNIT_LABELS[item.unit]}
        </span>
      </p>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Detay
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label="SKU" value={item.sku} mono />
            <Item label="Raf" value={item.location} />
            <Item
              label="İş emri birimleri"
              value={(item.units.length ? item.units : [item.unit])
                .map((unit) => STOCK_UNIT_LABELS[unit])
                .join(' · ')}
            />
            <Item
              label="Min. seviye"
              value={`${formatQuantity(item.minLevel)} ${STOCK_UNIT_LABELS[item.unit]}`}
              mono
            />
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
            {item.movements.map((m) => (
              <li
                key={m.id}
                className="border-b border-border/60 pb-3 last:border-0"
              >
                <p className="text-sm">{m.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {m.actorName} ·{' '}
                  <span className="mono">{formatDateTimeTr(m.at)}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <FileAttachments
        ownerEntity="stock"
        ownerId={item.id}
        canManage={canManage}
      />

      <EntityAuditTrail entity="stock" entityId={item.id} />

      <EditStockDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        item={item}
      />

      <AdjustStockDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        stockId={item.id}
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
      {/* Raf gibi opsiyonel alanlar bos kalabilir: tire ile ve soluk gosterilir. */}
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
