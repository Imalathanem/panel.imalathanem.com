import { StatusChip } from '@/components/ui/status-chip'
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONE,
  isIssued,
  PAYMENT_STATUS_LABELS,
} from '@/lib/invoice'
import type { Invoice } from '@/types/invoice.types'

export function InvoiceStatusChip({ invoice }: { invoice: Invoice }) {
  if (!isIssued(invoice.status)) {
    return (
      <StatusChip tone={INVOICE_STATUS_TONE[invoice.status]}>
        {INVOICE_STATUS_LABELS[invoice.status]}
      </StatusChip>
    )
  }
  if (invoice.overdue) {
    return <StatusChip tone="run">Gecikmiş</StatusChip>
  }
  const tone =
    invoice.paymentStatus === 'odendi'
      ? 'ok'
      : invoice.paymentStatus === 'kismi'
        ? 'ship'
        : 'wait'
  return (
    <StatusChip tone={tone}>
      {PAYMENT_STATUS_LABELS[invoice.paymentStatus]}
    </StatusChip>
  )
}
