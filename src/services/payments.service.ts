import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CreatePaymentPayload,
  OpenInvoice,
  Payment,
  PaymentDirection,
  PaymentListParams,
} from '@/types/payment.types'

export const paymentsService = {
  async list(params: PaymentListParams = {}): Promise<Paginated<Payment>> {
    const response = await apiClient.get<Paginated<Payment>>('/payments', {
      params,
    })
    return response.data
  },

  async create(payload: CreatePaymentPayload): Promise<Payment> {
    const response = await apiClient.post<Payment>('/payments', payload)
    return response.data
  },

  async allocate(
    id: string,
    allocations: { invoiceId: string; amount: number }[],
  ): Promise<Payment> {
    const response = await apiClient.post<Payment>(`/payments/${id}/allocate`, {
      allocations,
    })
    return response.data
  },

  async cancel(id: string): Promise<Payment> {
    const response = await apiClient.post<Payment>(`/payments/${id}/cancel`)
    return response.data
  },

  async openInvoices(
    customerId: string,
    direction: PaymentDirection,
  ): Promise<OpenInvoice[]> {
    const response = await apiClient.get<OpenInvoice[]>(
      '/payments/open-invoices',
      {
        params: { customerId, direction },
      },
    )
    return response.data
  },
}
