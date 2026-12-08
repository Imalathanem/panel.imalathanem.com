/**
 * api.imalathanem.com/src/common/invoice/invoice-math.ts kopyasi. Yalniz
 * formdaki canli onizleme icin; kesin tutar sunucudan gelir. Degisiklik iki
 * tarafta birlikte yapilir, testler ayni vakalari tasir.
 */
import type { InvoiceTotals, LineAmounts } from '@/types/invoice.types'

/** Tum tutarlar kurus cinsinden tam sayi. */
export interface MathLine {
  quantity: number
  unitPrice: number
  /** %, 0-100 */
  discountRate: number
  vatRate: number
  /** Tevkifat payi (x/10); yoksa null. */
  withholdingRate: number | null
  /** Ozel matrah (kurus); yoksa null. */
  specialBase: number | null
}

function roundKurus(value: number): number {
  return Math.round(value)
}

/**
 * Fatura tutarlarini hesaplar. Yuvarlama satir bazinda yapilir; toplamlar
 * yuvarlanmis satirlarin toplamidir (GIB belgesindeki toplamlarla tutarli).
 */
export function computeInvoice(
  lines: MathLine[],
  generalDiscount: number,
): { lines: LineAmounts[]; totals: InvoiceTotals } {
  const partial = lines.map((line) => {
    const gross = roundKurus(line.quantity * line.unitPrice)
    const lineDiscount = roundKurus((gross * line.discountRate) / 100)
    return { line, gross, lineDiscount, afterLine: gross - lineDiscount }
  })

  const sumAfter = partial.reduce((sum, row) => sum + row.afterLine, 0)
  if (generalDiscount > sumAfter) {
    throw new RangeError('Genel iskonto fatura tutarını aşamaz')
  }

  // Oransal pay asagi yuvarlanir; artan kurus tutari olan son satira.
  const shares = partial.map((row) =>
    sumAfter === 0
      ? 0
      : Math.floor((generalDiscount * row.afterLine) / sumAfter),
  )
  const remainder = generalDiscount - shares.reduce((a, b) => a + b, 0)
  const lastWithAmount = partial
    .map((row) => row.afterLine > 0)
    .lastIndexOf(true)
  if (remainder > 0 && lastWithAmount >= 0) {
    shares[lastWithAmount] += remainder
  }

  const amounts: LineAmounts[] = partial.map((row, index) => {
    const net = row.afterLine - shares[index]
    const vatBase = row.line.specialBase ?? net
    const vat = roundKurus((vatBase * row.line.vatRate) / 100)
    const withholding =
      row.line.withholdingRate === null
        ? 0
        : roundKurus((vat * row.line.withholdingRate) / 10)
    return {
      gross: row.gross,
      lineDiscount: row.lineDiscount,
      generalDiscountShare: shares[index],
      net,
      vatBase,
      vat,
      withholding,
    }
  })

  const byRate = new Map<number, { rate: number; base: number; vat: number }>()
  amounts.forEach((amount, index) => {
    const rate = lines[index].vatRate
    const bucket = byRate.get(rate) ?? { rate, base: 0, vat: 0 }
    bucket.base += amount.vatBase
    bucket.vat += amount.vat
    byRate.set(rate, bucket)
  })

  const sum = (pick: (amount: LineAmounts) => number) =>
    amounts.reduce((total, amount) => total + pick(amount), 0)

  const taxBase = sum((a) => a.net)
  const vat = sum((a) => a.vat)
  const withholding = sum((a) => a.withholding)

  return {
    lines: amounts,
    totals: {
      lineExtension: sum((a) => a.gross),
      discount: sum((a) => a.lineDiscount) + generalDiscount,
      taxBase,
      vatByRate: [...byRate.values()].sort((a, b) => a.rate - b.rate),
      vat,
      withholding,
      payable: taxBase + vat - withholding,
    },
  }
}
