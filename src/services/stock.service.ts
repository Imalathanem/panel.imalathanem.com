import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  AdjustStockInput,
  CreateStockInput,
  StockItem,
  StockListParams,
  StockStats,
  UpdateStockInput,
} from '@/types/stock.types'

export const stockService = {
  async list(params: StockListParams = {}): Promise<Paginated<StockItem>> {
    const response = await apiClient.get<Paginated<StockItem>>('/stock', {
      params,
    })
    return response.data
  },

  async getById(id: string): Promise<StockItem> {
    const response = await apiClient.get<StockItem>(`/stock/${id}`)
    return response.data
  },

  async getStats(): Promise<StockStats> {
    const response = await apiClient.get<StockStats>('/stock/stats')
    return response.data
  },

  async create(payload: CreateStockInput): Promise<StockItem> {
    const response = await apiClient.post<StockItem>('/stock', payload)
    return response.data
  },

  async update(id: string, payload: UpdateStockInput): Promise<StockItem> {
    const response = await apiClient.patch<StockItem>(`/stock/${id}`, payload)
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/stock/${id}`)
  },

  async adjust(id: string, payload: AdjustStockInput): Promise<StockItem> {
    const response = await apiClient.post<StockItem>(
      `/stock/${id}/movements`,
      payload,
    )
    return response.data
  },
}
