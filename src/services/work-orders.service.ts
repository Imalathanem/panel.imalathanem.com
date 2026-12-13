import { apiClient } from '@/lib/api'
import type { ProcessStep } from '@/lib/process'
import type { Paginated } from '@/types/auth.types'
import type {
  CreateQuoteInput,
  QuoteStatus,
  CreateWorkOrderInput,
  StepMember,
  WorkOrder,
  WorkOrderCollection,
  WorkOrderListParams,
  WorkOrderStats,
  WorkOrderStatus,
  UpdateWorkOrderInput,
} from '@/types/work-order.types'

/**
 * Değişim noktası: gerçek `/work-orders` API’si.
 * Mock store artık kullanılmıyor.
 */
export const workOrdersService = {
  async list(params: WorkOrderListParams = {}): Promise<Paginated<WorkOrder>> {
    const query: Record<string, string | number> = {}

    if (params.search) query.search = params.search
    if (params.status && params.status !== 'hepsi') {
      query.status = params.status
    } else if (params.status === 'hepsi') {
      query.status = 'hepsi'
    }
    if (params.customerId) query.customerId = params.customerId
    if (params.sort) query.sort = params.sort
    if (params.limit !== undefined) query.limit = params.limit
    if (params.page !== undefined) query.page = params.page
    if (params.pageSize !== undefined) query.pageSize = params.pageSize

    const response = await apiClient.get<Paginated<WorkOrder>>('/work-orders', {
      params: query,
    })
    return response.data
  },

  async getById(id: string): Promise<WorkOrder> {
    const response = await apiClient.get<WorkOrder>(`/work-orders/${id}`)
    return response.data
  },

  /** Onaylı teklif yoksa null. */
  async getCollection(id: string): Promise<WorkOrderCollection | null> {
    const response = await apiClient.get<WorkOrderCollection | null>(
      `/work-orders/${id}/collection`,
    )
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

  async update(id: string, payload: UpdateWorkOrderInput): Promise<WorkOrder> {
    const response = await apiClient.patch<WorkOrder>(
      `/work-orders/${id}`,
      payload,
    )
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/work-orders/${id}`)
  },

  async addNote(id: string, message: string): Promise<WorkOrder> {
    const response = await apiClient.post<WorkOrder>(
      `/work-orders/${id}/notes`,
      { message },
    )
    return response.data
  },

  async addQuote(id: string, payload: CreateQuoteInput): Promise<WorkOrder> {
    const response = await apiClient.post<WorkOrder>(
      `/work-orders/${id}/quotes`,
      payload,
    )
    return response.data
  },

  async updateQuote(
    id: string,
    quoteId: string,
    payload: CreateQuoteInput,
  ): Promise<WorkOrder> {
    const response = await apiClient.put<WorkOrder>(
      `/work-orders/${id}/quotes/${quoteId}`,
      payload,
    )
    return response.data
  },

  async decideQuote(
    id: string,
    quoteId: string,
    status: QuoteStatus,
  ): Promise<WorkOrder> {
    const response = await apiClient.patch<WorkOrder>(
      `/work-orders/${id}/quotes/${quoteId}`,
      { status },
    )
    return response.data
  },

  async deleteQuote(id: string, quoteId: string): Promise<WorkOrder> {
    const response = await apiClient.delete<WorkOrder>(
      `/work-orders/${id}/quotes/${quoteId}`,
    )
    return response.data
  },

  /** Adım ataması için ekip listesi; rol sunucuda `:key`'den türer. */
  async listStepMembers(key: ProcessStep): Promise<StepMember[]> {
    const response = await apiClient.get<StepMember[]>(
      `/work-orders/step-members/${key}`,
    )
    return response.data
  },

  /** Adım formundan ekip üyesi; rol sunucuda `:key`'den türer. */
  async createStepMember(
    key: ProcessStep,
    payload: {
      name: string
      email: string
      phone: string
    },
  ): Promise<StepMember> {
    const response = await apiClient.post<StepMember>(
      `/work-orders/step-members/${key}`,
      {
        ...payload,
        email: payload.email || undefined,
        phone: payload.phone || undefined,
      },
    )
    return response.data
  },

  /**
   * Adım kaydı. Sunucu, kendinden önceki adımlar kaydedilmemişse 400 döner —
   * sihirbazdaki buton kilidi tek başına yeterli değil.
   */
  async saveStep(
    id: string,
    key: ProcessStep,
    payload: Record<string, unknown>,
  ): Promise<WorkOrder> {
    const response = await apiClient.put<WorkOrder>(
      `/work-orders/${id}/steps/${key}`,
      payload,
    )
    return response.data
  },

  async updateStatus(id: string, status: WorkOrderStatus): Promise<WorkOrder> {
    const response = await apiClient.patch<WorkOrder>(
      `/work-orders/${id}/status`,
      { status },
    )
    return response.data
  },
}
