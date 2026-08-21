import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CreateProductionInput,
  ProductionJob,
  ProductionListParams,
  ProductionStats,
  ProductionStatus,
  UpdateProductionInput,
} from '@/types/production.types'

export const productionService = {
  async list(params: ProductionListParams = {}): Promise<Paginated<ProductionJob>> {
    const response = await apiClient.get<Paginated<ProductionJob>>('/production', {
      params,
    })
    return response.data
  },

  async getById(id: string): Promise<ProductionJob> {
    const response = await apiClient.get<ProductionJob>(`/production/${id}`)
    return response.data
  },

  async getStats(): Promise<ProductionStats> {
    const response = await apiClient.get<ProductionStats>('/production/stats')
    return response.data
  },

  async create(payload: CreateProductionInput): Promise<ProductionJob> {
    const response = await apiClient.post<ProductionJob>('/production', payload)
    return response.data
  },

  async update(
    id: string,
    payload: UpdateProductionInput,
  ): Promise<ProductionJob> {
    const response = await apiClient.patch<ProductionJob>(
      `/production/${id}`,
      payload,
    )
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/production/${id}`)
  },

  async updateStatus(
    id: string,
    status: ProductionStatus,
  ): Promise<ProductionJob> {
    const response = await apiClient.patch<ProductionJob>(
      `/production/${id}/status`,
      { status },
    )
    return response.data
  },
}
