export const STOCK_UNITS = [
  'adet',
  'kg',
  'metre',
  'metrekare',
  'takim',
] as const

export type StockUnit = (typeof STOCK_UNITS)[number]

/** Birim başına satış fiyatları (TRY). */
export type StockUnitPrices = Partial<Record<StockUnit, number>>

export type StockTone = 'yeterli' | 'kritik' | 'tukendi'

export interface StockMovement {
  id: string
  at: string
  actorName: string
  type: 'giris' | 'cikis' | 'created'
  quantity: number
  message: string
}

export interface StockItem {
  id: string
  code: string
  name: string
  sku: string
  quantity: number
  /** Stok takip birimi: quantity her zaman bu birimden. */
  unit: StockUnit
  /**
   * Ürünün iş emrinde seçilebileceği birimler. Bir ürün hem metre hem m²
   * olarak sipariş edilebilir; miktar dönüşümü yapılmaz.
   */
  units: StockUnit[]
  minLevel: number
  location: string
  unitPrices: StockUnitPrices
  createdAt: string
  updatedAt: string
  note: string | null
  movements: StockMovement[]
}

export interface StockStats {
  total: number
  critical: number
  empty: number
}

export type StockSort = 'ad' | 'miktar' | 'yeni'

export interface StockListParams {
  page?: number
  pageSize?: number
  search?: string
  tone?: StockTone | 'hepsi'
  sort?: StockSort
  limit?: number
}

export interface CreateStockInput {
  name: string
  sku: string
  quantity: number
  unit: StockUnit
  units: StockUnit[]
  minLevel: number
  location: string
  note?: string | null
  unitPrices: StockUnitPrices
}

export interface AdjustStockInput {
  type: 'giris' | 'cikis'
  quantity: number
  note?: string | null
}

export interface UpdateStockInput {
  name?: string
  sku?: string
  unit?: StockUnit
  units?: StockUnit[]
  minLevel?: number
  location?: string
  note?: string | null
  unitPrices?: StockUnitPrices
}
