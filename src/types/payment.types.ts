import type { Currency } from '@/types/account.types'

export type PaymentDirection = 'tahsilat' | 'odeme'
export type PaymentMethod = 'nakit' | 'havale' | 'kart' | 'diger'

export interface Payment {
  id: string
  direction: PaymentDirection
  customerId: string
  customerName: string
  accountId: string
  method: PaymentMethod
  amount: number
  unallocated: number
  currency: Currency
  date: string
  allocations: { invoiceId: string; amount: number }[]
  note: string | null
  status: 'posted' | 'reversed'
  actorName: string
  createdAt: string
}

export interface OpenInvoice {
  id: string
  number: string | null
  issueDate: string
  dueDate: string | null
  payable: number
  remaining: number
  overdue: boolean
}

export interface CreatePaymentPayload {
  direction: PaymentDirection
  customerId: string
  accountId: string
  method: PaymentMethod
  amount: number
  date: string
  /** null: sunucu otomatik dagitir */
  allocations: { invoiceId: string; amount: number }[] | null
  note: string | null
}

export interface PaymentListParams {
  page?: number
  pageSize?: number
  customerId?: string
  accountId?: string
  direction?: PaymentDirection
}
