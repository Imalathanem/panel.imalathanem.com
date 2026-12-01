import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ClipboardList,
  Clock,
  Download,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { CriticalStockTable } from '@/components/reports/CriticalStockTable'
import { MonthlyBars } from '@/components/reports/MonthlyBars'
import {
  StatusBreakdown,
  type StatusRow,
} from '@/components/reports/StatusBreakdown'
import { TopDebtorsTable } from '@/components/reports/TopDebtorsTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { StatTile } from '@/components/ui/stat-tile'
import { formatNetBalances } from '@/lib/accounts'
import {
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_TONE,
} from '@/lib/production'
import { SHIPMENT_STATUS_LABELS, SHIPMENT_STATUS_TONE } from '@/lib/shipping'
import { STATUS_TONE, WORK_ORDER_STATUS_LABELS } from '@/lib/work-order'
import { reportsService } from '@/services/reports.service'
import type { ReportSummary } from '@/types/report.types'

function toCsv(summary: ReportSummary): string {
  const lines = [
    'bolum;anahtar;deger',
    ...summary.workOrders.byMonth.map(
      (row) => `is emri aylik;${row.month};${row.count}`,
    ),
    ...summary.workOrders.byStatus.map(
      (row) => `is emri durum;${row.key};${row.count}`,
    ),
    ...summary.production.byStatus.map(
      (row) => `uretim durum;${row.key};${row.count}`,
    ),
    ...summary.shipping.byStatus.map(
      (row) => `sevkiyat durum;${row.key};${row.count}`,
    ),
    `cari;alacak;${JSON.stringify(summary.customers.receivableByCurrency)}`,
    `cari;borc;${JSON.stringify(summary.customers.payableByCurrency)}`,
    ...summary.stock.critical.map(
      (row) => `kritik stok;${row.code} ${row.name};${row.quantity}`,
    ),
  ]

  return lines.join('\n')
}

export function ReportsPage() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const params = useMemo(
    () => ({ from: from || undefined, to: to || undefined }),
    [from, to],
  )

  const summaryQuery = useQuery({
    queryKey: ['reports', 'summary', params],
    queryFn: () => reportsService.getSummary(params),
  })

  const downloadCsv = (summary: ReportSummary) => {
    // Excel Türkçe yerelde noktalı virgülle ayrılmış dosyayı doğru açar.
    const blob = new Blob(['\uFEFF' + toCsv(summary)], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `rapor-${summary.range.from.slice(0, 10)}-${summary.range.to.slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapor"
        description="Seçilen aralıkta iş emri, üretim, sevkiyat ve cari özeti."
        actions={
          summaryQuery.data ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => downloadCsv(summaryQuery.data)}
            >
              <Download className="mr-1.5 size-4" aria-hidden="true" />
              CSV indir
            </Button>
          ) : null
        }
      />

      {/* Filtreler grafiklerin üstünde tek satırda. */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="report-from">Başlangıç</Label>
          <Input
            id="report-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="w-44"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="report-to">Bitiş</Label>
          <Input
            id="report-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="w-44"
          />
        </div>
        {from || to ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setFrom('')
              setTo('')
            }}
          >
            Son 12 aya dön
          </Button>
        ) : null}
      </div>

      <QueryState
        query={summaryQuery}
        skeleton={
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        }
      >
        {(summary) => (
          <div className="space-y-6">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile
                label="İş emri"
                value={summary.workOrders.total}
                icon={ClipboardList}
                hint="Seçilen aralıkta açılan"
              />
              <StatTile
                label="Ortalama tamamlanma"
                value={
                  summary.workOrders.avgCompletionDays === null
                    ? '—'
                    : `${summary.workOrders.avgCompletionDays} gün`
                }
                icon={Clock}
                hint="Tamamlanan iş emirleri"
              />
              <StatTile
                label="Geciken"
                value={summary.workOrders.overdue}
                icon={AlertTriangle}
                hint="Termini geçmiş, açık"
              />
              <StatTile
                label="Net alacak"
                value={formatNetBalances(
                  summary.customers.receivableByCurrency,
                  summary.customers.payableByCurrency,
                )}
                icon={Wallet}
              />
            </dl>

            <section className="rounded-lg border border-border bg-card p-5">
              <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
                Aylık iş emri hacmi
              </h2>
              <MonthlyBars
                data={summary.workOrders.byMonth}
                label="Aylık açılan iş emri sayısı"
              />
            </section>

            <div className="grid gap-6 lg:grid-cols-3">
              <BreakdownCard
                title="İş emri durumu"
                rows={summary.workOrders.byStatus.map<StatusRow>((row) => ({
                  label: WORK_ORDER_STATUS_LABELS[row.key],
                  count: row.count,
                  tone: STATUS_TONE[row.key],
                }))}
              />
              <BreakdownCard
                title="Üretim durumu"
                rows={summary.production.byStatus.map<StatusRow>((row) => ({
                  label: PRODUCTION_STATUS_LABELS[row.key],
                  count: row.count,
                  tone: PRODUCTION_STATUS_TONE[row.key],
                }))}
              />
              <BreakdownCard
                title="Sevkiyat durumu"
                rows={summary.shipping.byStatus.map<StatusRow>((row) => ({
                  label: SHIPMENT_STATUS_LABELS[row.key],
                  count: row.count,
                  tone: SHIPMENT_STATUS_TONE[row.key],
                }))}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-lg border border-border bg-card p-5">
                <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
                  Kritik stok
                </h2>
                <CriticalStockTable rows={summary.stock.critical} />
              </section>

              <section className="rounded-lg border border-border bg-card p-5">
                <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
                  En yüksek alacaklar
                </h2>
                <TopDebtorsTable rows={summary.customers.topDebtors} />
              </section>
            </div>
          </div>
        )}
      </QueryState>
    </div>
  )
}

function BreakdownCard({ title, rows }: { title: string; rows: StatusRow[] }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="mb-4 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {title}
      </h2>
      <StatusBreakdown rows={rows} />
    </section>
  )
}
