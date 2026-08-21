import { delay, MockApiError } from '@/mocks/latency'
import { accountsStore } from '@/mocks/accounts.store'
import type {
  AccountListParams,
  AccountParty,
  AccountStats,
  AddTransactionInput,
  CreateAccountInput,
} from '@/types/account.types'

export const accountsService = {
  async list(params: AccountListParams = {}): Promise<AccountParty[]> {
    await delay()
    return accountsStore.list(params)
  },

  async getById(id: string): Promise<AccountParty> {
    await delay()
    const item = accountsStore.getById(id)
    if (!item) throw new MockApiError('Cari hesap bulunamadı', 404)
    return item
  },

  async getStats(): Promise<AccountStats> {
    await delay(200)
    return accountsStore.getStats()
  },

  async create(payload: CreateAccountInput): Promise<AccountParty> {
    await delay(450)
    return accountsStore.create(payload)
  },

  async addTransaction(
    id: string,
    payload: AddTransactionInput,
  ): Promise<AccountParty> {
    await delay(300)
    try {
      return accountsStore.addTransaction(id, payload)
    } catch {
      throw new MockApiError('Cari hesap bulunamadı', 404)
    }
  },
}
