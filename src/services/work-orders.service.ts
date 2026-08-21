import { apiClient } from '@/lib/api'
import type {
  CreateWorkOrderInput,
  WorkOrder,
  WorkOrderListParams,
  WorkOrderStats,
  WorkOrderStatus,
} from '@/types/work-order.types'

/**
 * Değişim noktası: gerçek `/work-orders` API’si.
 * Mock store artık kullanılmıyor.
 */
export const workOrdersService = {
  async list(params: WorkOrderListParams = {}): Promise<WorkOrder[]> {
    const query: Record<string, string | number> = {}

    if (params.search) query.search = params.search
    if (params.status && params.status !== 'hepsi') {
      query.status = params.status
    } else if (params.status === 'hepsi') {
      query.status = 'hepsi'
    }
    if (params.sort) query.sort = params.sort
    if (params.limit !== undefined) query.limit = params.limit

    const response = await apiClient.get<WorkOrder[]>('/work-orders', {
      params: query,
    })
    return response.data
  },

  async getById(id: string): Promise<WorkOrder> {
    const response = await apiClient.get<WorkOrder>(`/work-orders/${id}`)
    return response.data
  },

  async getStats(): Promise<WorkOrderStats> {
    const response = await apiClient.get<WorkOrderStats>('/work-orders/stats')
    return response.data
  },

  async create(payload: CreateWorkOrderInput): Promise<WorkOrder> {
    const response = await apiClient.post<WorkOrder>('/work-orders', payload)
    return response.data
  },

  async updateStatus(
    id: string,
    status: WorkOrderStatus,
  ): Promise<WorkOrder> {
    const response = await apiClient.patch<WorkOrder>(
      `/work-orders/${id}/status`,
      { status },
    )
    return response.data
  },
}
