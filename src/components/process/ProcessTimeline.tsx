import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import { formatDateTimeTr, formatQuoteAmountTr } from '@/lib/work-order'
import type { WorkOrder, WorkOrderStep } from '@/types/work-order.types'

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
    { key: 'dimensions', label: 'Ölçüler' },
    { key: 'notes', label: 'Not' },
  ],
  teklif: [],
  imalat: [
    { key: 'assigneeName', label: 'Usta' },
    { key: 'notes', label: 'Üretim notu' },
  ],
  teslimat: [
    { key: 'driverName', label: 'Şoför' },
    { key: 'notes', label: 'Sevkiyat notu' },
    { key: 'deliveredAt', label: 'Teslim tarihi', format: dateText },
    { key: 'address', label: 'Teslim adresi' },
  ],
  montaj: [
    { key: 'assigneeName', label: 'Usta' },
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
      const value = field.format
        ? field.format(raw)
        : typeof raw === 'string'
          ? raw.trim()
          : ''

      return { label: field.label, value }
    })
    .filter((row) => row.value.length > 0)
}

/** Teklif adımının kendi verisi yok: onaylı teklif iş emrinde durur. */
function quoteRows(order: WorkOrder): { label: string; value: string }[] {
  const approved = order.quotes.find(
    (quote) => quote.id === order.approvedQuoteId,
  )

  if (!approved) return []

  return [
    {
      label: 'Onaylı teklif',
      value: approved.title || `Teklif #${approved.no}`,
    },
    { label: 'Tutar', value: formatQuoteAmountTr(approved.amount) },
  ]
}

/**
 * Geçilen adımların dökümü. Kaynak `steps[]` — `activity[]` yalnızca mesaj
 * metni tutuyor, girilen alanlar orada yok.
 */
export function ProcessTimeline({ order }: ProcessTimelineProps) {
  const done = order.steps.filter((step) => step.status === 'tamamlandi')

  if (done.length === 0) return null

  return (
    <div className="mt-6 border-t border-border pt-4">
      <h3 className="mb-3 text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
        Geçmiş adımlar
      </h3>
      <ol className="space-y-4">
        {done.map((step) => {
          const rows =
            step.key === 'teklif' ? quoteRows(order) : detailRows(step)

          return (
            <li key={step.key} className="relative pl-5">
              <span
                aria-hidden="true"
                className="absolute top-1.5 left-0 size-2 rounded-full bg-status-ok"
              />
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="font-semibold">{PROCESS_STEP_LABELS[step.key]}</p>
                {step.savedAt ? (
                  <p className="text-xs text-muted-foreground">
                    {step.savedBy} ·{' '}
                    <span className="mono">
                      {formatDateTimeTr(step.savedAt)}
                    </span>
                  </p>
                ) : null}
              </div>
              {rows.length > 0 ? (
                <dl className="mt-1 space-y-0.5 text-sm">
                  {rows.map((row) => (
                    <div key={row.label} className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">{row.label}:</dt>
                      <dd className="whitespace-pre-wrap">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  Detay girilmedi.
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
