import type { QuoteVatRate } from '@/types/work-order.types'

export interface QuoteTotals {
  subtotal: number
  discount: number
  net: number
  vatAmount: number
  amount: number
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Sunucudaki computeQuoteTotals ile aynı hesap (önizleme için; kesin değer
 * sunucudan gelir). KDV iskonto düşüldükten sonraki tutara eklenir.
 */
export function computeQuoteTotals(
  subtotal: number,
  discount: number,
  vatRate: QuoteVatRate,
): QuoteTotals {
  const safeSubtotal = roundMoney(subtotal)
  const safeDiscount = roundMoney(Math.min(Math.max(discount, 0), safeSubtotal))
  const net = roundMoney(safeSubtotal - safeDiscount)
  const vatAmount = roundMoney((net * vatRate) / 100)
  return {
    subtotal: safeSubtotal,
    discount: safeDiscount,
    net,
    vatAmount,
    amount: roundMoney(net + vatAmount),
  }
}

export const QUOTE_VAT_LABELS: Record<QuoteVatRate, string> = {
  0: 'KDV yok',
  1: '%1',
  10: '%10',
  20: '%20',
}
