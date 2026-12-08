import type { Currency } from '@/types/account.types'

export type InvoiceDirection = 'satis' | 'alis'
export type InvoiceType =
  'SATIS' | 'IADE' | 'TEVKIFAT' | 'ISTISNA' | 'OZELMATRAH'
export type InvoiceDocumentKind = 'ic' | 'efatura' | 'earsiv'
export type InvoiceStatus =
  | 'taslak'
  | 'kesildi'
  | 'gonderiliyor'
  | 'gonderildi'
  | 'kabul'
  | 'red'
  | 'hata'
  | 'iptal'
export type InvoiceUnit = 'C62' | 'KGM' | 'MTR' | 'MTK' | 'SET' | 'HUR' | 'DAY'
export type VatRate = 0 | 1 | 10 | 20
export type PaymentStatus = 'odenmedi' | 'kismi' | 'odendi'

export interface LineAmounts {
  gross: number
  lineDiscount: number
  generalDiscountShare: number
  net: number
  vatBase: number
  vat: number
  withholding: number
}

export interface InvoiceTotals {
  lineExtension: number
  discount: number
  taxBase: number
  vatByRate: { rate: number; base: number; vat: number }[]
  vat: number
  withholding: number
  payable: number
}

/** Formdan API'ye giden kalem; tutarlar kurus. */
export interface InvoiceLineInput {
  productId: string | null
  description: string
  quantity: number
  unit: InvoiceUnit
  unitPrice: number
  discountRate: number
  vatRate: VatRate
  vatExemptionCode: string | null
  withholdingCode: string | null
  withholdingRate: number | null
  specialBase: number | null
  specialBaseCode: string | null
}

export interface InvoiceLine extends InvoiceLineInput {
  id: string
  amounts: LineAmounts
}

export interface InvoiceParty {
  name: string
  taxNumber: string
  taxOffice: string
  address: string
  district: string
  city: string
  email: string
}

export interface Invoice {
  id: string
  direction: InvoiceDirection
  type: InvoiceType
  documentKind: InvoiceDocumentKind
  status: InvoiceStatus
  number: string | null
  customerId: string
  party: InvoiceParty
  issueDate: string
  dueDate: string | null
  currency: Currency
  exchangeRate: number | null
  lines: InvoiceLine[]
  discountTotal: number
  totals: InvoiceTotals
  paidAmount: number
  remaining: number
  paymentStatus: PaymentStatus
  overdue: boolean
  workOrderId: string | null
  quoteId: string | null
  refInvoiceId: string | null
  note: string | null
  issuedAt: string | null
  cancelledAt: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface SaveInvoicePayload {
  direction: InvoiceDirection
  type: InvoiceType
  customerId: string
  issueDate: string
  dueDate: string | null
  currency: Currency
  exchangeRate: number | null
  lines: InvoiceLineInput[]
  discountTotal: number
  workOrderId: string | null
  refInvoiceId: string | null
  note: string | null
}

export interface InvoiceListParams {
  page?: number
  pageSize?: number
  direction?: InvoiceDirection
  status?: InvoiceStatus
  customerId?: string
  workOrderId?: string
  paymentStatus?: PaymentStatus | 'gecikmis'
  from?: string
  to?: string
  search?: string
}
