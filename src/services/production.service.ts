import { delay, MockApiError } from '@/mocks/latency'
import { productionStore } from '@/mocks/production.store'
import type {
  CreateProductionInput,
  ProductionJob,
  ProductionListParams,
  ProductionStats,
  ProductionStatus,
} from '@/types/production.types'

export const productionService = {
  async list(params: ProductionListParams = {}): Promise<ProductionJob[]> {
    await delay()
    return productionStore.list(params)
  },

  async getById(id: string): Promise<ProductionJob> {
    await delay()
    const job = productionStore.getById(id)
    if (!job) throw new MockApiError('Üretim emri bulunamadı', 404)
    return job
  },

  async getStats(): Promise<ProductionStats> {
    await delay(200)
    return productionStore.getStats()
  },

  async create(payload: CreateProductionInput): Promise<ProductionJob> {
    await delay(450)
    return productionStore.create(payload)
  },

  async updateStatus(
    id: string,
    status: ProductionStatus,
  ): Promise<ProductionJob> {
    await delay(300)
    try {
      return productionStore.updateStatus(id, status)
    } catch {
      throw new MockApiError('Üretim emri bulunamadı', 404)
    }
  },
}
