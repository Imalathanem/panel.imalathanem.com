export const PRODUCTION_STATUSES = [
  'kuyrukta',
  'uretimde',
  'kalite',
  'tamamlandi',
] as const

export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number]

export const PRODUCTION_UNITS = [
  'adet',
  'kg',
  'metre',
  'metrekare',
  'takim',
] as const

export type ProductionUnit = (typeof PRODUCTION_UNITS)[number]

export interface ProductionActivity {
  id: string
  at: string
  actorName: string
  type: 'created' | 'status' | 'note'
  message: string
}

export interface ProductionJob {
  id: string
  code: string
  productName: string
  quantity: number
  unit: ProductionUnit
  status: ProductionStatus
  progress: number
  dueDate: string
  createdAt: string
  updatedAt: string
  assigneeName: string | null
  workOrderId: string | null
  workOrderCode: string | null
  note: string | null
  activity: ProductionActivity[]
}

export interface ProductionStats {
  queued: number
  running: number
  quality: number
  completed: number
}

export type ProductionSort = 'termin' | 'yeni' | 'durum'

export interface ProductionListParams {
  page?: number
  pageSize?: number
  search?: string
  workOrderId?: string
  status?: ProductionStatus | 'hepsi'
  sort?: ProductionSort
  limit?: number
}

export interface CreateProductionInput {
  productName: string
  quantity: number
  unit: ProductionUnit
  dueDate: string
  assigneeName?: string | null
  workOrderId?: string | null
  note?: string | null
}

export interface UpdateProductionInput {
  productName?: string
  quantity?: number
  unit?: ProductionUnit
  dueDate?: string
  assigneeName?: string | null
  note?: string | null
}
