import { describe, expect, it } from 'vitest'
import { computeInvoice, type MathLine } from '@/lib/invoice-math'

const line = (overrides: Partial<MathLine> = {}): MathLine => ({
  quantity: 1,
  unitPrice: 10000,
  discountRate: 0,
  vatRate: 20,
  withholdingRate: null,
  specialBase: null,
  ...overrides,
})

/** API'deki invoice-math.spec ile ayni vakalar: iki kopya ayrismasin. */
describe('computeInvoice (panel kopyasi)', () => {
  it('tek kalem', () => {
    expect(computeInvoice([line({ quantity: 2 })], 0).totals.payable).toBe(
      24000,
    )
  })

  it('ondalik miktar', () => {
    expect(
      computeInvoice([line({ quantity: 1.5, unitPrice: 333 })], 0).lines[0]!
        .gross,
    ).toBe(500)
  })

  it('genel iskonto dagitimi', () => {
    const result = computeInvoice([line(), line({ unitPrice: 20000 })], 1000)
    expect(result.lines.map((l) => l.generalDiscountShare)).toEqual([333, 667])
  })

  it('genel iskonto toplamdan buyukse hata', () => {
    expect(() => computeInvoice([line()], 10001)).toThrow(
      'Genel iskonto fatura tutarını aşamaz',
    )
  })

  it('KDV kirilimi', () => {
    const result = computeInvoice(
      [line({ vatRate: 20 }), line({ vatRate: 1 })],
      0,
    )
    expect(result.totals.vatByRate).toEqual([
      { rate: 1, base: 10000, vat: 100 },
      { rate: 20, base: 10000, vat: 2000 },
    ])
  })

  it('tevkifat', () => {
    expect(
      computeInvoice([line({ withholdingRate: 5 })], 0).totals.payable,
    ).toBe(11000)
  })

  it('ozel matrah', () => {
    expect(
      computeInvoice([line({ specialBase: 4000 })], 0).totals.payable,
    ).toBe(10800)
  })
})
