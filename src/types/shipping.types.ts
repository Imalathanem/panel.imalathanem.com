export const SHIPMENT_STATUSES = [
  'hazirlaniyor',
  'yolda',
  'teslim',
] as const

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number]

export interface ShipmentActivity {
  id: string
  at: string
  actorName: string
  type: 'created' | 'status' | 'note'
  message: string
}

export interface Shipment {
  id: string
  code: string
  customerId: string | null
  customerName: string
  address: string
  packageCount: number
  vehiclePlate: string | null
  driverUserId: string | null
  driverName: string | null
  status: ShipmentStatus
  dueDate: string
  createdAt: string
  updatedAt: string
  workOrderId: string | null
  workOrderCode: string | null
  note: string | null
  activity: ShipmentActivity[]
}

export interface ShipmentStats {
  preparing: number
  inTransit: number
  delivered: number
}

export type ShipmentSort = 'termin' | 'yeni' | 'durum'

export interface ShipmentListParams {
  page?: number
  pageSize?: number
  search?: string
  customerId?: string
  workOrderId?: string
  status?: ShipmentStatus | 'hepsi'
  sort?: ShipmentSort
  limit?: number
}

export interface CreateShipmentInput {
  customerId?: string | null
  customerName?: string
  address: string
  packageCount: number
  dueDate: string
  vehiclePlate?: string | null
  driverUserId?: string | null
  workOrderId?: string | null
  note?: string | null
}

export interface UpdateShipmentInput {
  address?: string
  packageCount?: number
  dueDate?: string
  vehiclePlate?: string | null
  driverUserId?: string | null
  note?: string | null
}

/** Sevkiyat sorumlusu olarak atanabilecek ekip uyeleri. */
export interface ShipmentDriver {
  id: string
  name: string
  role: 'owner' | 'sofor'
}
