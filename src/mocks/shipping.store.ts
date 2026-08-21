import type {
  CreateShipmentInput,
  Shipment,
  ShipmentListParams,
  ShipmentStats,
  ShipmentStatus,
} from '@/types/shipping.types'
import { SHIPMENT_STATUS_LABELS } from '@/lib/shipping'
import { SEED_SHIPMENTS } from './shipping.seed'

let shipments: Shipment[] = structuredClone(SEED_SHIPMENTS)

function parseCodeSuffix(code: string): number {
  const match = /SV-\d{4}-(\d+)$/.exec(code)
  return match ? Number(match[1]) : 0
}

function nextCode(): string {
  const year = new Date().getFullYear()
  const max = shipments.reduce(
    (acc, item) => Math.max(acc, parseCodeSuffix(item.code)),
    0,
  )
  return `SV-${year}-${String(max + 1).padStart(4, '0')}`
}

function sortList(
  list: Shipment[],
  sort: ShipmentListParams['sort'] = 'yeni',
): Shipment[] {
  const copy = [...list]
  if (sort === 'termin') {
    return copy.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
    )
  }
  if (sort === 'durum') {
    const order: ShipmentStatus[] = ['hazirlaniyor', 'yolda', 'teslim']
    return copy.sort(
      (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
    )
  }
  return copy.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export const shippingStore = {
  list(params: ShipmentListParams = {}): Shipment[] {
    const search = params.search?.trim().toLocaleLowerCase('tr-TR') ?? ''
    const status = params.status ?? 'hepsi'
    let result = shipments.filter((item) => {
      if (status !== 'hepsi' && item.status !== status) return false
      if (!search) return true
      const haystack =
        `${item.code} ${item.customerName} ${item.address} ${item.workOrderCode ?? ''}`.toLocaleLowerCase(
          'tr-TR',
        )
      return haystack.includes(search)
    })
    result = sortList(result, params.sort)
    if (params.limit !== undefined) result = result.slice(0, params.limit)
    return structuredClone(result)
  },

  getById(id: string): Shipment | null {
    const found = shipments.find((item) => item.id === id)
    return found ? structuredClone(found) : null
  },

  getStats(): ShipmentStats {
    return {
      preparing: shipments.filter((s) => s.status === 'hazirlaniyor').length,
      inTransit: shipments.filter((s) => s.status === 'yolda').length,
      delivered: shipments.filter((s) => s.status === 'teslim').length,
    }
  },

  create(payload: CreateShipmentInput): Shipment {
    const now = new Date().toISOString()
    const created: Shipment = {
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      code: nextCode(),
      customerName: payload.customerName,
      address: payload.address,
      packageCount: payload.packageCount,
      vehiclePlate: payload.vehiclePlate || null,
      driverName: payload.driverName || null,
      status: 'hazirlaniyor',
      dueDate: new Date(payload.dueDate).toISOString(),
      createdAt: now,
      updatedAt: now,
      workOrderCode: payload.workOrderCode || null,
      note: payload.note ?? null,
      activity: [
        {
          id: `sa-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'created',
          message: 'Sevkiyat oluşturuldu',
        },
      ],
    }
    shipments = [created, ...shipments]
    return structuredClone(created)
  },

  updateStatus(id: string, status: ShipmentStatus): Shipment {
    const index = shipments.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Sevkiyat bulunamadı')
    const current = shipments[index]!
    const now = new Date().toISOString()
    const updated: Shipment = {
      ...current,
      status,
      updatedAt: now,
      activity: [
        {
          id: `sa-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'status',
          message: `Durum: ${SHIPMENT_STATUS_LABELS[status]}`,
        },
        ...current.activity,
      ],
    }
    shipments = [
      ...shipments.slice(0, index),
      updated,
      ...shipments.slice(index + 1),
    ]
    return structuredClone(updated)
  },
}
