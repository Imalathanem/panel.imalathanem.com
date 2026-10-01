import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import {
  formatDateTimeTr,
  formatDateTr,
  formatQuoteAmountTr,
} from '@/lib/work-order'
import { StatusChip } from '@/components/ui/status-chip'
import type { WorkOrder, WorkOrderStep } from '@/types/work-order.types'
import { formatAssigneeNames } from '@/components/work-orders/steps/step-data'
import {
  formatOlcuMeasureTr,
  olcuLineMeasure,
  toOlcuFormLine,
} from '@/lib/olcu-line'

interface ProcessTimelineProps {
  order: WorkOrder
}

interface DetailField {
  key: string
  label: string
  format?: (value: unknown) => string
}

const dateText = (value: unknown) =>
  typeof value === 'string' && value ? formatDateTimeTr(value) : ''

const boolText = (value: unknown) =>
  value === true ? 'Evet' : value === false ? 'Hayır' : ''

/**
 * Adım başına gösterilecek alanlar. Eski kayıtlar migrate edilmedi:
 * artık yazılmayan alanlar (adres, ekip, müşteri onayı, tarihler) listede
 * kalır ki geçmiş iş emirlerinin detayı kaybolmasın.
 */
const STEP_DETAILS: Record<ProcessStep, DetailField[]> = {
  olcu: [
    { key: 'measuredAt', label: 'Ölçü tarihi', format: dateText },
    { key: 'notes', label: 'Not' },
  ],
  teklif: [],
  imalat: [
    { key: 'assigneeName', label: 'Ustalar' },
    { key: 'notes', label: 'Üretim notu' },
  ],
  teslimat: [
    { key: 'driverName', label: 'Şoför' },
    { key: 'notes', label: 'Sevkiyat notu' },
    { key: 'deliveredAt', label: 'Teslim tarihi', format: dateText },
    { key: 'address', label: 'Teslim adresi' },
  ],
  montaj: [
    { key: 'assigneeName', label: 'Ustalar' },
    { key: 'notes', label: 'Montaj notu' },
    { key: 'installedAt', label: 'Montaj tarihi', format: dateText },
    { key: 'teamName', label: 'Montaj ekibi' },
    { key: 'customerApproved', label: 'Müşteri onayı', format: boolText },
  ],
}

/** Boş, null ve tanınmayan alanlar atlanır — eski kayıtlar patlatmaz. */
function detailRows(step: WorkOrderStep): { label: string; value: string }[] {
  const data = step.data ?? {}

  return STEP_DETAILS[step.key]
    .map((field) => {
      const raw = data[field.key]
      const value =
        field.key === 'assigneeName'
          ? formatAssigneeNames(data)
          : field.format
            ? field.format(raw)
            : typeof raw === 'string'
              ? raw.trim()
              : ''

      return { label: field.label, value }
    })
    .filter((row) => row.value.length > 0)
}

function olcuRows(step: WorkOrderStep): { label: string; value: string }[] {
  const data = step.data ?? {}
  const rows: { label: string; value: string }[] = []

  if (typeof data.dimensions === 'string' && data.dimensions.trim()) {
    rows.push({ label: 'Özet', value: data.dimensions.trim() })
  }

  if (Array.isArray(data.lines)) {
    for (const [index, raw] of data.lines.entries()) {
      const line = toOlcuFormLine(raw)
      const measure = formatOlcuMeasureTr(olcuLineMeasure(line), line.unit)
      // Ölçüde fiyat opsiyonel: fiyatsız satır tutar göstermez.
      const total =
        line.unitPrice === ''
          ? 'fiyat teklifte'
          : formatQuoteAmountTr(
              Number((raw as Record<string, unknown>).lineTotal ?? 0),
            )

      rows.push({
        label: line.productName || `Satır ${index + 1}`,
        value: `${measure} · ${total}`,
      })
    }
  }

  if (typeof data.totalAmount === 'number' && data.totalAmount > 0) {
    rows.push({
      label: 'Tahmini tutar',
      value: formatQuoteAmountTr(data.totalAmount),
    })
  }

  return rows
}

/** Teklif adımının kendi verisi yok: onaylı teklif iş emrinde durur. */
function quoteRows(order: WorkOrder): { label: string; value: string }[] {
  const approved = order.quotes.find(
    (quote) => quote.id === order.approvedQuoteId,
  )

  if (!approved) return []

  const rows: { label: string; value: string }[] = [
    {
      label: 'Onaylı teklif',
      value: approved.title || `Teklif #${approved.no}`,
    },
    { label: 'Tutar', value: formatQuoteAmountTr(approved.amount) },
  ]

  if (approved.validUntil) {
    rows.push({
      label: 'Geçerlilik',
      value: formatDateTr(approved.validUntil),
    })
  }

  if (approved.note) {
    rows.push({ label: 'Teklif notu', value: approved.note })
  }

  if (approved.decidedBy) {
    rows.push({ label: 'Onaylayan', value: approved.decidedBy })
  }

  if (approved.decidedAt) {
    rows.push({
      label: 'Onay tarihi',
      value: formatDateTimeTr(approved.decidedAt),
    })
  }

  return rows
}

function stepRows(step: WorkOrderStep, order: WorkOrder) {
  if (step.key === 'teklif') return quoteRows(order)
  if (step.key === 'olcu') {
    const lineRows = olcuRows(step)
    const baseRows = detailRows(step)
    return [...lineRows, ...baseRows]
  }
  return detailRows(step)
}

/**
 * Tamamlanan adımların dökümü. Süreç kartından ayrı bir bölüm olarak
 * gösterilir; kaynak `steps[]` — `activity[]` yalnızca mesaj metni tutuyor.
 */
export function ProcessTimeline({ order }: ProcessTimelineProps) {
  const completed = order.steps
    .filter((step) => step.status === 'tamamlandi')
    .sort((a, b) => a.order - b.order)

  if (completed.length === 0) return null

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Adım geçmişi
        </h2>
        <p className="mono text-xs text-muted-foreground">
          {completed.length} / {order.steps.length} adım
        </p>
      </div>

      <ol className="relative space-y-0">
        {completed.map((step, index) => {
          const rows = stepRows(step, order)
          const isLast = index === completed.length - 1

          return (
            <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className="absolute top-8 left-[0.6875rem] h-[calc(100%-1.25rem)] w-px bg-border"
                />
              ) : null}

              <div className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-status-ok bg-status-ok/10">
                <span className="mono text-[0.625rem] font-bold text-status-ok-text">
                  {index + 1}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">
                    {PROCESS_STEP_LABELS[step.key]}
                  </p>
                  <StatusChip tone="ok">Tamamlandı</StatusChip>
                </div>

                {step.savedAt ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {step.savedBy ?? '—'}
                    {' · kaydedildi '}
                    <span className="mono">
                      {formatDateTimeTr(step.savedAt)}
                    </span>
                  </p>
                ) : null}

                {rows.length > 0 ? (
                  <dl className="mt-3 grid gap-2 rounded-md border border-border/70 bg-muted/30 p-3 text-sm sm:grid-cols-2">
                    {rows.map((row) => (
                      <div key={row.label} className="min-w-0">
                        <dt className="text-[0.6875rem] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                          {row.label}
                        </dt>
                        <dd className="mt-0.5 whitespace-pre-wrap font-medium">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Bu adımda ek alan girilmedi.
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
