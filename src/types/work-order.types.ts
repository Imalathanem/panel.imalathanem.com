export const WORK_ORDER_STATUSES = [
  'bekliyor',
  'uretimde',
  'sevkiyatta',
  'tamamlandi',
] as const

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number]

export const WORK_ORDER_UNITS = ['adet', 'kg', 'metre', 'takim'] as const

export type WorkOrderUnit = (typeof WORK_ORDER_UNITS)[number]

export interface WorkOrderActivity {
  id: string
  at: string
  actorName: string
  type: 'created' | 'status' | 'note'
  message: string
}

export interface WorkOrder {
  id: string
  code: string
  /** Cari karta referans. Serbest metinle açılan eski kayıtlarda null. */
  customerId: string | null
  customerName: string
  productName: string
  quantity: number
  unit: WorkOrderUnit
  status: WorkOrderStatus
  progress: number
  dueDate: string
  createdAt: string
  updatedAt: string
  assigneeName: string | null
  note: string | null
  activity: WorkOrderActivity[]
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
  productName: string
  quantity: number
  unit: WorkOrderUnit
  dueDate: string
  assigneeName?: string | null
  note?: string | null
}

export interface UpdateWorkOrderInput {
  customerId?: string
  productName?: string
  quantity?: number
  unit?: WorkOrderUnit
  dueDate?: string
  assigneeName?: string | null
  note?: string | null
}
