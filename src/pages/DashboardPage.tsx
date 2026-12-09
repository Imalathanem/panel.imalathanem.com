import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Package, Plus, Receipt, Wallet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { WorkOrderCard } from '@/components/work-orders/WorkOrderCard'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { UpcomingDueList } from '@/components/dashboard/UpcomingDueList'
import { CriticalStockTable } from '@/components/reports/CriticalStockTable'
import { StepLoad } from '@/components/reports/StepLoad'
import { TopDebtorsTable } from '@/components/reports/TopDebtorsTable'
import { WeeklyFlowBars } from '@/components/reports/WeeklyFlowBars'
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
import {
  canCreateWorkOrder,
  canReadWorkOrders,
  canViewOperations,
  canViewReports,
} from '@/lib/permissions'
import {
  formatDateTr,
  isOverdue,
  STATUS_TONE,
  WORK_ORDER_STATUS_LABELS,
} from '@/lib/work-order'
import { cn } from '@/lib/utils'
import { invoicesService } from '@/services/invoices.service'
import { reportsService } from '@/services/reports.service'
import { workOrdersService } from '@/services/work-orders.service'

export function DashboardPage() {
  const { profile } = useAuth()
  const [dialogOpen, setDialogOpen] = useState(false)
  const processSteps = profile?.organization.processSteps ?? []
  const canCreate = canCreateWorkOrder(profile?.user)

  const canReadWork = canReadWorkOrders(profile?.user)
  const canSeeOperations = canViewOperations(profile?.user)
  const statsQuery = useQuery({
    enabled: canReadWork,
    queryKey: ['work-orders', 'stats'],
    queryFn: workOrdersService.getStats,
  })

  // Onbellekte sayfalama zarfi durmali: iyimser ekleme ['work-orders','list']
  // onekindeki tum sorgulara yaziyor, dizi tutan sorgu o akisi kirar.
  const recentQuery = useQuery({
    enabled: canReadWork,
    queryKey: ['work-orders', 'list', { limit: 5, sort: 'yeni' }],
    queryFn: () => workOrdersService.list({ limit: 5, sort: 'yeni' }),
    select: (page) => page.items,
  })

  // Geciken is ve kritik stok herkese; mali veri (net alacak) yalnizca
  // raporu gorebilen rollere.
  const canSeeMoney = canViewReports(profile?.user)
  const operationsQuery = useQuery({
    enabled: canSeeOperations,
    queryKey: ['reports', 'operations'],
    queryFn: reportsService.getOperations,
  })
  const summaryQuery = useQuery({
    queryKey: ['reports', 'summary', {}],
    queryFn: () => reportsService.getSummary(),
    enabled: canSeeMoney,
  })
  const overdueParams = {
    paymentStatus: 'gecikmis',
    direction: 'satis',
    pageSize: 1,
  } as const
  const overdueInvoicesQuery = useQuery({
    queryKey: ['invoices', 'list', overdueParams],
    queryFn: () => invoicesService.list(overdueParams),
    enabled: canSeeMoney,
  })
  const operations = canSeeOperations ? operationsQuery.data : undefined
  const sectionSkeleton = <Skeleton className="h-40 w-full" />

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

      {canReadWork ? (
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
      ) : null}

      {operations ? (
        <dl
          className={`grid grid-cols-2 gap-3 ${canSeeMoney ? 'lg:grid-cols-4' : ''}`}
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
          {canSeeMoney ? (
            <Link
              to="/cari/faturalar?paymentStatus=gecikmis"
              className="rounded-lg transition-opacity hover:opacity-80"
            >
              <StatTile
                label="Vadesi geçen fatura"
                value={overdueInvoicesQuery.data?.total ?? 0}
                icon={Receipt}
                hint="Tahsil edilmemiş"
              />
            </Link>
          ) : null}
        </dl>
      ) : null}

      {canSeeOperations ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <DashboardSection title="Haftalık iş akışı">
            <QueryState query={operationsQuery} skeleton={sectionSkeleton}>
              {(data) => <WeeklyFlowBars data={data.weekly} />}
            </QueryState>
          </DashboardSection>

          <DashboardSection
            title="Adımlarda bekleyen iş"
            link={{ to: '/is-emirleri', label: 'İş emirleri →' }}
          >
            <QueryState query={operationsQuery} skeleton={sectionSkeleton}>
              {(data) => <StepLoad steps={processSteps} counts={data.byStep} />}
            </QueryState>
          </DashboardSection>
        </div>
      ) : null}

      {canReadWork ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {canSeeOperations ? (
            <DashboardSection title="Yaklaşan terminler">
              <QueryState query={operationsQuery} skeleton={sectionSkeleton}>
                {(data) => <UpcomingDueList rows={data.upcoming} />}
              </QueryState>
            </DashboardSection>
          ) : null}

          <DashboardSection
            title="Son iş emirleri"
            link={{ to: '/is-emirleri', label: 'Tümünü gör →' }}
          >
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
          </DashboardSection>
        </div>
      ) : null}

      <div className={cn('grid gap-6', canSeeMoney && 'lg:grid-cols-2')}>
        {canSeeOperations ? (
          <DashboardSection
            title="Kritik stok"
            link={{ to: '/stok', label: 'Stok →' }}
          >
            <QueryState query={operationsQuery} skeleton={sectionSkeleton}>
              {(data) => <CriticalStockTable rows={data.critical} />}
            </QueryState>
          </DashboardSection>
        ) : null}

        {canSeeMoney ? (
          <DashboardSection
            title="En yüksek alacaklar"
            link={{ to: '/cari', label: 'Cari →' }}
          >
            <QueryState query={summaryQuery} skeleton={sectionSkeleton}>
              {(summary) => (
                <TopDebtorsTable rows={summary.customers.topDebtors} />
              )}
            </QueryState>
          </DashboardSection>
        ) : null}
      </div>

      <NewWorkOrderDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

function DashboardSection({
  title,
  link,
  children,
}: {
  title: string
  link?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <section className="min-w-0 rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {link ? (
          <Link
            to={link.to}
            className="text-sm font-medium text-brand-dark hover:underline"
          >
            {link.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}
