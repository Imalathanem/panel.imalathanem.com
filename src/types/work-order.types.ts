export const WORK_ORDER_STATUSES = [
  'bekliyor',
  'uretimde',
  'sevkiyatta',
  'tamamlandi',
] as const

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number]

export const WORK_ORDER_UNITS = ['adet', 'kg', 'metre', 'metrekare', 'takim'] as const

export type WorkOrderUnit = (typeof WORK_ORDER_UNITS)[number]

export const QUOTE_STATUSES = [
  'beklemede',
  'onaylandi',
  'reddedildi',
] as const

export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

export interface WorkOrderQuote {
  id: string
  /** İş emri içinde sıralı teklif numarası. */
  no: number
  title: string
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
  type: 'created' | 'status' | 'note' | 'quote'
  message: string
}

export interface WorkOrder {
  id: string
  code: string
  /** Cari karta referans. Serbest metinle açılan eski kayıtlarda null. */
  customerId: string | null
  customerName: string
  /** Stok kartına referans. Serbest metinle açılan eski kayıtlarda null. */
  productId: string | null
  productName: string
  /** Açılışta girilmemiş olabilir; iş emri açıldıktan sonra doldurulur. */
  quantity: number | null
  unit: WorkOrderUnit | null
  status: WorkOrderStatus
  progress: number
  dueDate: string
  createdAt: string
  updatedAt: string
  assigneeName: string | null
  note: string | null
  quotes: WorkOrderQuote[]
  /** Onaylı teklifin kimliği ve tutarı; quotes dizisinden türetilir. */
  approvedQuoteId: string | null
  approvedAmount: number | null
  activity: WorkOrderActivity[]
}

export interface CreateQuoteInput {
  title?: string
  amount: number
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

export interface CreateWorkOrderInput {
  customerId?: string | null
  customerName?: string
  productId?: string | null
  productName?: string
  dueDate: string
  assigneeName?: string | null
  note?: string | null
}

export interface UpdateWorkOrderInput {
  customerId?: string
  productId?: string
  productName?: string
  /** null gönderilirse alan temizlenir: miktar henüz belli değil demektir. */
  quantity?: number | null
  unit?: WorkOrderUnit | null
  dueDate?: string
  assigneeName?: string | null
  note?: string | null
}
