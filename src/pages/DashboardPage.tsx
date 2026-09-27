import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Package, Plus, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkOrderCard } from '@/components/work-orders/WorkOrderCard'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { ProcessRail } from '@/components/process/ProcessRail'
import { NewWorkOrderDialog } from '@/components/work-orders/NewWorkOrderDialog'
import { Button } from '@/components/ui/button'
import { Meter } from '@/components/ui/meter'
import { Skeleton } from '@/components/ui/skeleton'
import { StatTile } from '@/components/ui/stat-tile'
import { StatusChip } from '@/components/ui/status-chip'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatNetBalances } from '@/lib/accounts'
import { useAuth } from '@/hooks/useAuth'
import { canCreateWorkOrder, canViewReports } from '@/lib/permissions'
import {
  formatDateTr,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'
import { cn } from '@/lib/utils'
import { reportsService } from '@/services/reports.service'
import { workOrdersService } from '@/services/work-orders.service'
import type { ProcessStep } from '@/lib/process'

export function DashboardPage() {
  const { profile } = useAuth()
  const [dialogOpen, setDialogOpen] = useState(false)
  const processSteps = profile?.organization.processSteps ?? []
  const canCreate = canCreateWorkOrder(profile?.user.role)

  const statsQuery = useQuery({
    queryKey: ['work-orders', 'stats'],
    queryFn: workOrdersService.getStats,
  })

  // Onbellekte sayfalama zarfi durmali: iyimser ekleme ['work-orders','list']
  // onekindeki tum sorgulara yaziyor, dizi tutan sorgu o akisi kirar.
  const recentQuery = useQuery({
    queryKey: ['work-orders', 'list', { limit: 5, sort: 'yeni' }],
    queryFn: () => workOrdersService.list({ limit: 5, sort: 'yeni' }),
    select: (page) => page.items,
  })

  // Geciken is ve kritik stok herkese; mali veri (net alacak) yalnizca
  // raporu gorebilen rollere.
  const canSeeMoney = canViewReports(profile?.user.role)
  const operationsQuery = useQuery({
    queryKey: ['reports', 'operations'],
    queryFn: reportsService.getOperations,
  })
  const summaryQuery = useQuery({
    queryKey: ['reports', 'summary', {}],
    queryFn: () => reportsService.getSummary(),
    enabled: canSeeMoney,
  })
  const operations = operationsQuery.data

  const stepCounts = buildStepCounts(processSteps, recentQuery.data ?? [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Panel"
        description={
          profile ? `${profile.organization.name} özeti` : 'İmalathane özeti'
        }
        actions={
          canCreate ? (
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1.5 size-4" aria-hidden="true" />
              Yeni iş emri
            </Button>
          ) : null
        }
      />

      <QueryState
        query={statsQuery}
        skeleton={
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full" />
            ))}
          </div>
        }
      >
        {(stats) => (
          <dl className="stagger-children grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Açık" value={stats.open} />
            <StatTile label="Üretimde" value={stats.running} />
            <StatTile label="Sevkiyat" value={stats.shipping} />
            <StatTile label="Tamamlanan" value={stats.completed} />
          </dl>
        )}
      </QueryState>

      {operations ? (
        <dl
          className={`grid grid-cols-2 gap-3 ${canSeeMoney ? 'lg:grid-cols-3' : ''}`}
        >
          <StatTile
            label="Geciken iş emri"
            value={operations.overdueWorkOrders}
            icon={AlertTriangle}
            hint="Termini geçmiş, açık"
          />
          <StatTile
            label="Kritik stok"
            value={operations.criticalStock + operations.emptyStock}
            icon={Package}
            hint={`${operations.emptyStock} kalem tükendi`}
          />
          {canSeeMoney && summaryQuery.data ? (
            <StatTile
              label="Net alacak"
              value={formatNetBalances(
                summaryQuery.data.customers.receivableByCurrency,
                summaryQuery.data.customers.payableByCurrency,
              )}
              icon={Wallet}
            />
          ) : null}
        </dl>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold">Son iş emirleri</h2>
            <Link
              to="/is-emirleri"
              className="text-sm font-medium text-brand-dark hover:underline"
            >
              Tümünü gör →
            </Link>
          </div>

          <QueryState
            query={recentQuery}
            skeleton={
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            }
            isEmpty={(data) => data.length === 0}
            empty={
              <p className="text-sm text-muted-foreground">
                Henüz iş emri yok.
              </p>
            }
          >
            {(orders) => (
              <>
                <ul className="flex flex-col gap-3 sm:hidden">
                  {orders.map((order) => (
                    <li key={order.id}>
                      <WorkOrderCard order={order} />
                    </li>
                  ))}
                </ul>
                <Table className="hidden sm:table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>İş emri</TableHead>
                      <TableHead className="hidden sm:table-cell">
                        Müşteri
                      </TableHead>
                      <TableHead>Termin</TableHead>
                      <TableHead>Durum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell>
                          <Link
                            to={`/is-emirleri/${order.id}`}
                            className="mono font-semibold text-brand-dark hover:underline"
                          >
                            {order.code}
                          </Link>
                          {order.title ? (
                            <p className="mt-0.5 text-sm font-medium">
                              {order.title}
                            </p>
                          ) : null}
                          <Meter
                            value={order.progress}
                            className="mt-1.5 max-w-28"
                          />
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {order.customerName}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'mono',
                            isOverdue(order.dueDate, order.status) &&
                              'font-semibold text-destructive',
                          )}
                        >
                          {formatDateTr(order.dueDate)}
                        </TableCell>
                        <TableCell>
                          <StatusChip tone={STATUS_TONE[order.status]}>
                            {WORK_ORDER_STATUS_LABELS[order.status]}
                          </StatusChip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </QueryState>
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-4 font-semibold">Süreciniz</h2>
          <ProcessRail steps={processSteps} counts={stepCounts} />
          <p className="mt-4 text-xs text-muted-foreground">
            Sayaçlar son iş emirlerine göre yaklaşık dağılımdır.
          </p>
        </section>
      </div>

      <NewWorkOrderDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function buildStepCounts(
  steps: ProcessStep[],
  orders: { status: string; progress: number }[],
): Partial<Record<ProcessStep, number>> {
  if (steps.length === 0) return {}

  const counts: Partial<Record<ProcessStep, number>> = {}
  for (const step of steps) counts[step] = 0

  for (const order of orders) {
    if (order.status === 'tamamlandi') {
      const last = steps[steps.length - 1]
      if (last) counts[last] = (counts[last] ?? 0) + 1
      continue
    }
    const index = Math.min(
      Math.floor((order.progress / 100) * steps.length),
      steps.length - 1,
    )
    const step = steps[Math.max(index, 0)]
    if (step) counts[step] = (counts[step] ?? 0) + 1
  }

  return counts
}
