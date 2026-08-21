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
  customerName: string
  address: string
  packageCount: number
  vehiclePlate: string | null
  driverName: string | null
  status: ShipmentStatus
  dueDate: string
  createdAt: string
  updatedAt: string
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
  search?: string
  status?: ShipmentStatus | 'hepsi'
  sort?: ShipmentSort
  limit?: number
}

export interface CreateShipmentInput {
  customerName: string
  address: string
  packageCount: number
  dueDate: string
  vehiclePlate?: string | null
  driverName?: string | null
  workOrderCode?: string | null
  note?: string | null
}
