import { delay, MockApiError } from '@/mocks/latency'
import { stockStore } from '@/mocks/stock.store'
import type {
  AdjustStockInput,
  CreateStockInput,
  StockItem,
  StockListParams,
  StockStats,
} from '@/types/stock.types'

export const stockService = {
  async list(params: StockListParams = {}): Promise<StockItem[]> {
    await delay()
    return stockStore.list(params)
  },

  async getById(id: string): Promise<StockItem> {
    await delay()
    const item = stockStore.getById(id)
    if (!item) throw new MockApiError('Stok kartı bulunamadı', 404)
    return item
  },

  async getStats(): Promise<StockStats> {
    await delay(200)
    return stockStore.getStats()
  },

  async create(payload: CreateStockInput): Promise<StockItem> {
    await delay(450)
    return stockStore.create(payload)
  },

  async adjust(id: string, payload: AdjustStockInput): Promise<StockItem> {
    await delay(300)
    try {
      return stockStore.adjust(id, payload)
    } catch (error) {
      if (error instanceof Error) {
        throw new MockApiError(error.message, 400)
      }
      throw new MockApiError('Stok kartı bulunamadı', 404)
    }
  },
}
