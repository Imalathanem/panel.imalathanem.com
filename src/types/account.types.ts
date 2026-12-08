export const ACCOUNT_TYPES = ['musteri', 'tedarikci'] as const

export type AccountType = (typeof ACCOUNT_TYPES)[number]

export type AccountTone = 'alacakli' | 'borclu' | 'dengede'

export const CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'] as const

export type Currency = (typeof CURRENCIES)[number]

export const DEFAULT_CURRENCY: Currency = 'TRY'

/** Form / API ile girilebilen hareket tipleri. */
/** Elle duzeltme turleri; faturalar artik Faturalar ekranindan kesilir. */
export const TRANSACTION_TYPES = ['tahsilat', 'odeme'] as const

export type ManualTransactionType = (typeof TRANSACTION_TYPES)[number]

export type TransactionType =
  | ManualTransactionType
  | 'fatura'
  | 'iptal'
  | 'alis_faturasi'
  | 'iade_satis'
  | 'iade_alis'
  | 'ters_kayit'

export type CurrencyTotals = Partial<Record<Currency, number>>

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
  currency: Currency
  phone: string
  city: string
  address: string
  /** VKN (10 hane) veya TC kimlik (11 hane). Zorunlu degil. */
  taxNumber: string
  taxOffice: string
  district: string
  email: string
  /** Varsayilan vade (gun) */
  paymentTermDays: number | null
  balance: number
  createdAt: string
  updatedAt: string
  note: string | null
  transactions: AccountTransaction[]
}

export interface AccountStats {
  total: number
  receivableByCurrency: CurrencyTotals
  payableByCurrency: CurrencyTotals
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
  currency?: Currency
  phone?: string
  city?: string
  address?: string
  taxNumber?: string
  taxOffice?: string
  district?: string
  email?: string
  paymentTermDays?: number | null
  note?: string | null
}

export interface AddTransactionInput {
  type: ManualTransactionType
  amount: number
  note?: string | null
}

export interface UpdateAccountInput {
  name?: string
  type?: AccountType
  currency?: Currency
  phone?: string
  city?: string
  address?: string
  taxNumber?: string
  taxOffice?: string
  district?: string
  email?: string
  paymentTermDays?: number | null
  note?: string | null
}
