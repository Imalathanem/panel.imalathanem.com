import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  Invoice,
  InvoiceListParams,
  SaveInvoicePayload,
} from '@/types/invoice.types'

export const invoicesService = {
  async list(params: InvoiceListParams = {}): Promise<Paginated<Invoice>> {
    const response = await apiClient.get<Paginated<Invoice>>('/invoices', {
      params,
    })
    return response.data
  },

  async getById(id: string): Promise<Invoice> {
    const response = await apiClient.get<Invoice>(`/invoices/${id}`)
    return response.data
  },

  async create(payload: SaveInvoicePayload): Promise<Invoice> {
    const response = await apiClient.post<Invoice>('/invoices', payload)
    return response.data
  },

  async update(id: string, payload: SaveInvoicePayload): Promise<Invoice> {
    const response = await apiClient.patch<Invoice>(`/invoices/${id}`, payload)
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/invoices/${id}`)
  },

  async issue(id: string): Promise<Invoice> {
    const response = await apiClient.post<Invoice>(`/invoices/${id}/issue`)
    return response.data
  },

  async cancel(id: string): Promise<Invoice> {
    const response = await apiClient.post<Invoice>(`/invoices/${id}/cancel`)
    return response.data
  },
}
