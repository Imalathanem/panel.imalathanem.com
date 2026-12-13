import { discountToAmount } from '@/lib/quote'
import type { StockUnit, StockUnitPrices } from '@/types/stock.types'
import type { DiscountType } from '@/types/work-order.types'

export interface OlcuLineFormItem {
  productId: string
  productName: string
  /** Serbest kalem: stok kartı yok, başlık elle girilir. Formda kalır, API'ye gitmez. */
  free: boolean
  /** Form icinde birim secenekleri; API'ye gitmez. */
  productUnits: StockUnit[]
  /** Form icinde birim fiyat haritasi; API'ye gitmez. */
  productUnitPrices: StockUnitPrices
  unit: StockUnit
  width: number | ''
  length: number | ''
  quantity: number | ''
  unitPrice: number | ''
  /** Yalnızca teklif kaleminde kullanılır. */
  discountType: DiscountType
  discountValue: number | ''
}

export function emptyOlcuLine(): OlcuLineFormItem {
  return {
    productId: '',
    productName: '',
    free: false,
    productUnits: [],
    productUnitPrices: {},
    unit: 'adet',
    width: '',
    length: '',
    quantity: '',
    unitPrice: '',
    discountType: 'tutar',
    discountValue: '',
  }
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

export function olcuLineMeasure(
  line: Pick<OlcuLineFormItem, 'unit' | 'width' | 'length' | 'quantity'>,
): number {
  switch (line.unit) {
    case 'metrekare':
      return Number(line.width || 0) * Number(line.length || 0)
    case 'metre':
      return Number(line.length || 0)
    default:
      return Number(line.quantity || 0)
  }
}

/** İskonto öncesi satır tutarı. */
export function olcuLineGross(
  line: Pick<
    OlcuLineFormItem,
    'unit' | 'width' | 'length' | 'quantity' | 'unitPrice'
  >,
): number {
  return roundMoney(olcuLineMeasure(line) * Number(line.unitPrice || 0))
}

type DiscountableLine = Pick<
  OlcuLineFormItem,
  | 'unit'
  | 'width'
  | 'length'
  | 'quantity'
  | 'unitPrice'
  | 'discountType'
  | 'discountValue'
>

/** Kalem iskontosu (TL); iskonto girilmemişse 0. */
export function olcuLineDiscount(line: DiscountableLine): number {
  return discountToAmount(
    olcuLineGross(line),
    line.discountType,
    Number(line.discountValue || 0),
  )
}

/** Kalem iskontosu düşülmüş net satır tutarı. */
export function olcuLineTotal(line: DiscountableLine): number {
  return roundMoney(olcuLineGross(line) - olcuLineDiscount(line))
}

export function sumOlcuLineTotals(lines: DiscountableLine[]): number {
  return roundMoney(lines.reduce((sum, line) => sum + olcuLineTotal(line), 0))
}

export function olcuMeasureLabel(unit: StockUnit): string {
  switch (unit) {
    case 'metrekare':
      return 'm²'
    case 'metre':
      return 'm'
    case 'kg':
      return 'kg'
    case 'takim':
      return 'takım'
    default:
      return 'adet'
  }
}

export function olcuMeasurementSectionTitle(unit: StockUnit): string {
  switch (unit) {
    case 'metrekare':
      return 'Alan ölçüsü'
    case 'metre':
      return 'Uzunluk ölçüsü'
    default:
      return 'Miktar'
  }
}

export function olcuUnitPriceLabel(unit: StockUnit): string {
  return `Birim fiyat (TL / ${olcuMeasureLabel(unit)})`
}

export function olcuQuantityLabel(unit: StockUnit): string {
  if (unit === 'kg') return 'Ağırlık (kg)'
  if (unit === 'takim') return 'Takım adedi'
  if (unit === 'adet') return 'Adet'
  return `Miktar (${olcuMeasureLabel(unit)})`
}

export function formatOlcuMeasureTr(measure: number, unit: StockUnit): string {
  if (measure <= 0) return '—'
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 }).format(measure)} ${olcuMeasureLabel(unit)}`
}

/** Kaydedilmiş satırı (ölçü adımı ya da teklif kalemi) form satırına çevirir. */
export function toOlcuFormLine(raw: unknown): OlcuLineFormItem {
  const line = (raw ?? {}) as Record<string, unknown>
  const unit = (typeof line.unit === 'string' ? line.unit : 'adet') as StockUnit
  const productId = typeof line.productId === 'string' ? line.productId : ''
  const productName =
    typeof line.productName === 'string' ? line.productName : ''
  return {
    productId,
    productName,
    free: !productId && productName.trim() !== '',
    productUnits: [unit],
    productUnitPrices: {},
    unit,
    width: typeof line.width === 'number' ? line.width : '',
    length: typeof line.length === 'number' ? line.length : '',
    quantity: typeof line.quantity === 'number' ? line.quantity : '',
    unitPrice: typeof line.unitPrice === 'number' ? line.unitPrice : '',
    discountType: line.discountType === 'yuzde' ? 'yuzde' : 'tutar',
    discountValue:
      typeof line.discountValue === 'number' && line.discountValue > 0
        ? line.discountValue
        : '',
  }
}

/** Ölçü adımında kayıtlı satırlar; yoksa boş dizi. */
export function savedOlcuLines(
  data: Record<string, unknown> | null | undefined,
): OlcuLineFormItem[] {
  if (!data || !Array.isArray(data.lines)) return []
  return data.lines.map(toOlcuFormLine)
}

export function parseOlcuLinesFromStep(
  data: Record<string, unknown> | null | undefined,
): OlcuLineFormItem[] {
  const lines = savedOlcuLines(data)
  return lines.length > 0 ? lines : [emptyOlcuLine()]
}

export function serializeOlcuLine(line: OlcuLineFormItem) {
  return {
    productId: line.productId || null,
    productName: line.productName.trim(),
    unit: line.unit,
    width: line.unit === 'metrekare' ? Number(line.width) : null,
    length:
      line.unit === 'metrekare' || line.unit === 'metre'
        ? Number(line.length)
        : null,
    quantity:
      line.unit === 'metrekare' || line.unit === 'metre'
        ? null
        : Number(line.quantity),
    // Ölçü adımında fiyat opsiyonel: boşsa null gider.
    unitPrice: line.unitPrice === '' ? null : Number(line.unitPrice),
    // Yalnızca teklif kaleminde anlamlı; ölçü adımı iskonto göndermez.
    ...(Number(line.discountValue) > 0
      ? {
          discountType: line.discountType,
          discountValue: Number(line.discountValue),
        }
      : {}),
  }
}
