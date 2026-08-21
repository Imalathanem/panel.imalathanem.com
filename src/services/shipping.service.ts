import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CreateShipmentInput,
  Shipment,
  ShipmentDriver,
  ShipmentListParams,
  ShipmentStats,
  ShipmentStatus,
  UpdateShipmentInput,
} from '@/types/shipping.types'

export const shippingService = {
  async list(params: ShipmentListParams = {}): Promise<Paginated<Shipment>> {
    const response = await apiClient.get<Paginated<Shipment>>('/shipping', { params })
    return response.data
  },

  async getById(id: string): Promise<Shipment> {
    const response = await apiClient.get<Shipment>(`/shipping/${id}`)
    return response.data
  },

  async getStats(): Promise<ShipmentStats> {
    const response = await apiClient.get<ShipmentStats>('/shipping/stats')
    return response.data
  },

  /** Sevkiyata atanabilecek ekip üyeleri (şoför + sahip). */
  async listDrivers(): Promise<ShipmentDriver[]> {
    const response = await apiClient.get<ShipmentDriver[]>('/shipping/drivers')
    return response.data
  },

  async create(payload: CreateShipmentInput): Promise<Shipment> {
    const response = await apiClient.post<Shipment>('/shipping', payload)
    return response.data
  },

  async update(id: string, payload: UpdateShipmentInput): Promise<Shipment> {
    const response = await apiClient.patch<Shipment>(
      `/shipping/${id}`,
      payload,
    )
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/shipping/${id}`)
  },

  async updateStatus(id: string, status: ShipmentStatus): Promise<Shipment> {
    const response = await apiClient.patch<Shipment>(
      `/shipping/${id}/status`,
      { status },
    )
    return response.data
  },
}
