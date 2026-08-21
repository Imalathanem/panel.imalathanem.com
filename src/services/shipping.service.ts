import { delay, MockApiError } from '@/mocks/latency'
import { shippingStore } from '@/mocks/shipping.store'
import type {
  CreateShipmentInput,
  Shipment,
  ShipmentListParams,
  ShipmentStats,
  ShipmentStatus,
} from '@/types/shipping.types'

export const shippingService = {
  async list(params: ShipmentListParams = {}): Promise<Shipment[]> {
    await delay()
    return shippingStore.list(params)
  },

  async getById(id: string): Promise<Shipment> {
    await delay()
    const item = shippingStore.getById(id)
    if (!item) throw new MockApiError('Sevkiyat bulunamadı', 404)
    return item
  },

  async getStats(): Promise<ShipmentStats> {
    await delay(200)
    return shippingStore.getStats()
  },

  async create(payload: CreateShipmentInput): Promise<Shipment> {
    await delay(450)
    return shippingStore.create(payload)
  },

  async updateStatus(id: string, status: ShipmentStatus): Promise<Shipment> {
    await delay(300)
    try {
      return shippingStore.updateStatus(id, status)
    } catch {
      throw new MockApiError('Sevkiyat bulunamadı', 404)
    }
  },
}
