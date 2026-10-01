import { describe, expect, it } from 'vitest'
import { computeQuoteTotals } from '@/lib/quote'

describe('teklif toplamı', () => {
  it('iskontoyu düşüp KDV ekler', () => {
    expect(computeQuoteTotals(10_000, 500, 20)).toEqual({
      subtotal: 10_000,
      discount: 500,
      net: 9500,
      vatAmount: 1900,
      amount: 11_400,
    })
  })

  it('KDV yokken genel toplam net tutardır', () => {
    expect(computeQuoteTotals(1234.5, 0, 0).amount).toBe(1234.5)
  })
})
