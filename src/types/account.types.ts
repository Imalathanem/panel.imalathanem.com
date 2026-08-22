export const ACCOUNT_TYPES = ['musteri', 'tedarikci'] as const

export type AccountType = (typeof ACCOUNT_TYPES)[number]

export type AccountTone = 'alacakli' | 'borclu' | 'dengede'

export const TRANSACTION_TYPES = ['tahsilat', 'odeme', 'fatura'] as const

export type TransactionType = (typeof TRANSACTION_TYPES)[number]

export interface AccountTransaction {
  id: string
  at: string
  actorName: string
  type: TransactionType
  amount: number
  message: string
}

export interface AccountParty {
  id: string
  code: string
  name: string
  type: AccountType
  phone: string
  city: string
  address: string
  /** VKN (10 hane) veya TC kimlik (11 hane). Zorunlu degil. */
  taxNumber: string
  balance: number
  createdAt: string
  updatedAt: string
  note: string | null
  transactions: AccountTransaction[]
}

export interface AccountStats {
  total: number
  receivable: number
  payable: number
}

export type AccountSort = 'ad' | 'bakiye' | 'yeni'

export interface AccountListParams {
  page?: number
  pageSize?: number
  search?: string
  tone?: AccountTone | 'hepsi'
  type?: AccountType | 'hepsi'
  sort?: AccountSort
  limit?: number
}

export interface CreateAccountInput {
  name: string
  type: AccountType
  phone?: string
  city?: string
  address?: string
  taxNumber?: string
  note?: string | null
}

export interface AddTransactionInput {
  type: TransactionType
  amount: number
  note?: string | null
}

export interface UpdateAccountInput {
  name?: string
  type?: AccountType
  phone?: string
  city?: string
  address?: string
  taxNumber?: string
  note?: string | null
}
