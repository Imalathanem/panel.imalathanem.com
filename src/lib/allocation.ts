import type { OpenInvoice } from '@/types/payment.types'

export interface Allocation {
  invoiceId: string
  amount: number
}

/**
 * API'deki autoAllocate'in kopyasi (onizleme icin): vadesi en yakin/gecmis
 * olandan baslar; vadesizler sonra, fatura tarihine gore. Artan tutar avans.
 */
export function autoAllocate(
  amount: number,
  open: OpenInvoice[],
): Allocation[] {
  const time = (iso: string) => new Date(iso).getTime()
  const ordered = [...open].sort((a, b) => {
    if (a.dueDate && b.dueDate) return time(a.dueDate) - time(b.dueDate)
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    return time(a.issueDate) - time(b.issueDate)
  })

  const result: Allocation[] = []
  let left = amount
  for (const invoice of ordered) {
    if (left <= 0) break
    const share = Math.min(left, invoice.remaining)
    if (share > 0) {
      result.push({ invoiceId: invoice.id, amount: share })
      left -= share
    }
  }
  return result
}
