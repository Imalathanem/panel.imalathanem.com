import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  AccountListParams,
  AccountParty,
  AccountStats,
  AddTransactionInput,
  CreateAccountInput,
  UpdateAccountInput,
} from '@/types/account.types'

export const accountsService = {
  async list(params: AccountListParams = {}): Promise<Paginated<AccountParty>> {
    const response = await apiClient.get<Paginated<AccountParty>>(
      '/customers',
      {
        params,
      },
    )
    return response.data
  },

  async getById(id: string): Promise<AccountParty> {
    const response = await apiClient.get<AccountParty>(`/customers/${id}`)
    return response.data
  },

  async getStats(): Promise<AccountStats> {
    const response = await apiClient.get<AccountStats>('/customers/stats')
    return response.data
  },

  async create(payload: CreateAccountInput): Promise<AccountParty> {
    const response = await apiClient.post<AccountParty>('/customers', payload)
    return response.data
  },

  async update(id: string, payload: UpdateAccountInput): Promise<AccountParty> {
    const response = await apiClient.patch<AccountParty>(
      `/customers/${id}`,
      payload,
    )
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/customers/${id}`)
  },

  async addTransaction(
    id: string,
    payload: AddTransactionInput,
  ): Promise<AccountParty> {
    const response = await apiClient.post<AccountParty>(
      `/customers/${id}/transactions`,
      payload,
    )
    return response.data
  },
}
