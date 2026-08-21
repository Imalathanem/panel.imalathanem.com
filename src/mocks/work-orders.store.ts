import type {
  CreateWorkOrderInput,
  WorkOrder,
  WorkOrderListParams,
  WorkOrderStats,
  WorkOrderStatus,
} from '@/types/work-order.types'
import { WORK_ORDER_STATUS_LABELS } from '@/lib/work-order'
import { SEED_WORK_ORDERS } from './work-orders.seed'

/**
 * Bellek içi store. Mutasyonlar gerçekten değiştirir (liste↔detay tutarlı olsun).
 * Sayfa yenilenince seed’e döner — beklenen davranış.
 */
let orders: WorkOrder[] = structuredClone(SEED_WORK_ORDERS)

function parseCodeSuffix(code: string): number {
  const match = /İE-\d{4}-(\d+)$/.exec(code)
  return match ? Number(match[1]) : 0
}

function nextCode(): string {
  const year = new Date().getFullYear()
  const max = orders.reduce(
    (acc, order) => Math.max(acc, parseCodeSuffix(order.code)),
    0,
  )
  return `İE-${year}-${String(max + 1).padStart(4, '0')}`
}

function nextId(): string {
  return `wo-${crypto.randomUUID().slice(0, 8)}`
}

function sortOrders(
  list: WorkOrder[],
  sort: WorkOrderListParams['sort'] = 'yeni',
): WorkOrder[] {
  const copy = [...list]
  if (sort === 'termin') {
    return copy.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
    )
  }
  if (sort === 'durum') {
    const order: WorkOrderStatus[] = [
      'bekliyor',
      'uretimde',
      'sevkiyatta',
      'tamamlandi',
    ]
    return copy.sort(
      (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
    )
  }
  return copy.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export const workOrdersStore = {
  list(params: WorkOrderListParams = {}): WorkOrder[] {
    const search = params.search?.trim().toLocaleLowerCase('tr-TR') ?? ''
    const status = params.status ?? 'hepsi'

    let result = orders.filter((order) => {
      if (status !== 'hepsi' && order.status !== status) return false
      if (!search) return true
      const haystack =
        `${order.code} ${order.customerName} ${order.productName}`.toLocaleLowerCase(
          'tr-TR',
        )
      return haystack.includes(search)
    })

    result = sortOrders(result, params.sort)

    if (params.limit !== undefined) {
      result = result.slice(0, params.limit)
    }

    return structuredClone(result)
  },

  getById(id: string): WorkOrder | null {
    const found = orders.find((order) => order.id === id)
    return found ? structuredClone(found) : null
  },

  getStats(): WorkOrderStats {
    return {
      open: orders.filter((o) => o.status !== 'tamamlandi').length,
      running: orders.filter((o) => o.status === 'uretimde').length,
      shipping: orders.filter((o) => o.status === 'sevkiyatta').length,
      completed: orders.filter((o) => o.status === 'tamamlandi').length,
    }
  },

  create(payload: CreateWorkOrderInput): WorkOrder {
    const now = new Date().toISOString()
    const created: WorkOrder = {
      id: nextId(),
      code: nextCode(),
      customerName: payload.customerName,
      productName: payload.productName,
      quantity: payload.quantity,
      unit: payload.unit,
      status: 'bekliyor',
      progress: 0,
      dueDate: new Date(payload.dueDate).toISOString(),
      createdAt: now,
      updatedAt: now,
      assigneeName: payload.assigneeName ?? null,
      note: payload.note ?? null,
      activity: [
        {
          id: `a-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'created',
          message: 'İş emri oluşturuldu',
        },
      ],
    }
    orders = [created, ...orders]
    return structuredClone(created)
  },

  updateStatus(id: string, status: WorkOrderStatus): WorkOrder {
    const index = orders.findIndex((order) => order.id === id)
    if (index < 0) {
      throw new Error('İş emri bulunamadı')
    }

    const current = orders[index]!
    const now = new Date().toISOString()
    const progressByStatus: Record<WorkOrderStatus, number> = {
      bekliyor: Math.min(current.progress, 10),
      uretimde: Math.max(current.progress, 40),
      sevkiyatta: Math.max(current.progress, 85),
      tamamlandi: 100,
    }

    const updated: WorkOrder = {
      ...current,
      status,
      progress: progressByStatus[status],
      updatedAt: now,
      activity: [
        {
          id: `a-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'status',
          message: `Durum: ${WORK_ORDER_STATUS_LABELS[status]}`,
        },
        ...current.activity,
      ],
    }

    orders = [
      ...orders.slice(0, index),
      updated,
      ...orders.slice(index + 1),
    ]

    return structuredClone(updated)
  },
}
