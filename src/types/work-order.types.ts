import type { ProcessStep, UserRole } from '@/lib/process'
import type { StockUnit } from '@/types/stock.types'

export const WORK_ORDER_STATUSES = [
  'bekliyor',
  'uretimde',
  'sevkiyatta',
  'tamamlandi',
] as const

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number]

export const WORK_ORDER_UNITS = [
  'adet',
  'kg',
  'metre',
  'metrekare',
  'takim',
] as const

export type WorkOrderUnit = (typeof WORK_ORDER_UNITS)[number]

export const QUOTE_STATUSES = ['beklemede', 'onaylandi', 'reddedildi'] as const

export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

/** Teklifte seçilebilen KDV oranları; 0 = KDV eklenmez. */
export const QUOTE_VAT_RATES = [0, 1, 10, 20] as const

export type QuoteVatRate = (typeof QUOTE_VAT_RATES)[number]

/** İskonto ya sabit tutar (TL) ya da yüzde olarak girilir. */
export type DiscountType = 'tutar' | 'yuzde'

/** Ölçü satırıyla aynı biçim; ölçüde fiyat opsiyonel, teklifte dolu. */
export interface MeasuredLine {
  productId: string | null
  productName: string
  unit: StockUnit
  width: number | null
  length: number | null
  quantity: number | null
  unitPrice: number | null
  /** Kalem iskontosu düşülmüş net tutar. */
  lineTotal: number
  /** Yalnızca iskontolu teklif kaleminde dolu. */
  discountType?: DiscountType
  discountValue?: number
  discountAmount?: number
}

export interface WorkOrderQuote {
  id: string
  /** İş emri içinde sıralı teklif numarası. */
  no: number
  title: string
  /** Eski tekliflerde boş: tek tutarlı teklif. */
  lines: MeasuredLine[]
  /** KDV hariç kalem toplamı (ya da girilen tutar). */
  subtotal: number
  discount: number
  discountType?: DiscountType
  discountValue?: number
  vatRate: QuoteVatRate
  vatAmount: number
  /** Müşterinin ödeyeceği tutar: ara toplam − iskonto + KDV. */
  amount: number
  validUntil: string | null
  note: string | null
  status: QuoteStatus
  createdAt: string
  createdBy: string
  decidedAt: string | null
  decidedBy: string | null
}

export interface WorkOrderActivity {
  id: string
  at: string
  actorName: string
  type: 'created' | 'status' | 'note' | 'quote' | 'step'
  message: string
}

export const WORK_ORDER_STEP_STATUSES = ['bekliyor', 'tamamlandi'] as const

export type WorkOrderStepStatus = (typeof WORK_ORDER_STEP_STATUSES)[number]

/**
 * İş emri açılırken organizasyonun o anki adım seti ve sırası kopyalanır.
 * Ayarlar’da sonradan yapılan değişiklik açık iş emrini etkilemez.
 */
export interface WorkOrderStep {
  key: ProcessStep
  order: number
  status: WorkOrderStepStatus
  data: Record<string, unknown> | null
  savedAt: string | null
  savedBy: string | null
}

/** Adım ataması için ekip listesi satırı (GET /work-orders/step-members/:key). */
export interface StepMember {
  email?: string
  phone?: string
  id: string
  name: string
  role: UserRole
}

export interface WorkOrder {
  id: string
  code: string
  /** İşin kısa başlığı. Alan sonradan eklendi: eski kayıtlarda boş string. */
  title: string
  /** Cari karta referans. Serbest metinle açılan eski kayıtlarda null. */
  customerId: string | null
  customerName: string
  /** Stok kartına referans. Serbest metinle açılan eski kayıtlarda null. */
  productId: string | null
  /** Açılışta girilmemiş olabilir; boş string "henüz belli değil" demek. */
  productName: string
  /** Açılışta girilmemiş olabilir; iş emri açıldıktan sonra doldurulur. */
  quantity: number | null
  unit: WorkOrderUnit | null
  status: WorkOrderStatus
  progress: number
  /** Açılışta girilmemiş olabilir; iş emri açıldıktan sonra doldurulur. */
  dueDate: string | null
  createdAt: string
  updatedAt: string
  assigneeName: string | null
  note: string | null
  quotes: WorkOrderQuote[]
  /** Onaylı teklifin kimliği ve tutarı; quotes dizisinden türetilir. */
  approvedQuoteId: string | null
  approvedAmount: number | null
  /** Alan sonradan eklendi: eski kayıtlarda boş dizi — sihirbaz yerine
   *  durum ilerletme akışı geçerlidir. */
  steps: WorkOrderStep[]
  activity: WorkOrderActivity[]
}

export type QuoteLineInput = Omit<MeasuredLine, 'lineTotal' | 'discountAmount'>

export interface CreateQuoteInput {
  title?: string
  /** Kalemli teklif; yoksa `amount` KDV hariç ara toplamdır. */
  lines?: QuoteLineInput[]
  amount?: number
  discount?: number
  discountType?: DiscountType
  discountValue?: number
  vatRate?: QuoteVatRate
  validUntil?: string | null
  note?: string | null
}

export interface WorkOrderStats {
  open: number
  running: number
  shipping: number
  completed: number
}

export type WorkOrderSort = 'termin' | 'yeni' | 'durum'

export interface WorkOrderListParams {
  page?: number
  pageSize?: number
  search?: string
  customerId?: string
  status?: WorkOrderStatus | 'hepsi'
  sort?: WorkOrderSort
  limit?: number
}

/**
 * Açılışta yalnızca müşteri sorulur. Ürün, termin, sorumlu ve not iş emri
 * açıldıktan sonra süreç adımları ilerledikçe girilir.
 */
export interface CreateWorkOrderInput {
  title: string
  customerId?: string | null
  customerName?: string
}

export interface UpdateWorkOrderInput {
  title?: string
  customerId?: string
  customerName?: string
  productId?: string
  productName?: string
  /** null gönderilirse alan temizlenir: miktar henüz belli değil demektir. */
  quantity?: number | null
  unit?: WorkOrderUnit | null
  dueDate?: string
  assigneeName?: string | null
  note?: string | null
}

/** Onaylı teklif karşısındaki tahsilat; tutarlar kuruş, TL. */
export interface WorkOrderCollection {
  required: number
  /** Tevkifat düşülmüş, müşteriden tahsil edilecek tutar. */
  expected: number
  collected: number
  remaining: number
  invoiceCount: number
  complete: boolean
}
