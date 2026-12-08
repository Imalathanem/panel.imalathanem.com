import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CashAccount,
  CashMovement,
  CreateCashAccountPayload,
  TransferPayload,
} from '@/types/cash.types'

export const cashAccountsService = {
  async list(archived = false): Promise<CashAccount[]> {
    const response = await apiClient.get<CashAccount[]>('/cash-accounts', {
      params: archived ? { archived: 'true' } : {},
    })
    return response.data
  },

  async create(payload: CreateCashAccountPayload): Promise<CashAccount> {
    const response = await apiClient.post<CashAccount>(
      '/cash-accounts',
      payload,
    )
    return response.data
  },

  async update(
    id: string,
    payload: { name?: string; iban?: string | null },
  ): Promise<CashAccount> {
    const response = await apiClient.patch<CashAccount>(
      `/cash-accounts/${id}`,
      payload,
    )
    return response.data
  },

  async archive(id: string): Promise<void> {
    await apiClient.post(`/cash-accounts/${id}/archive`)
  },

  async movements(
    id: string,
    params: { page?: number; pageSize?: number } = {},
  ): Promise<Paginated<CashMovement>> {
    const response = await apiClient.get<Paginated<CashMovement>>(
      `/cash-accounts/${id}/movements`,
      { params },
    )
    return response.data
  },

  async transfer(payload: TransferPayload): Promise<void> {
    await apiClient.post('/cash-accounts/transfers', payload)
  },
}
