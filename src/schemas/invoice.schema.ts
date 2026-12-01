import { z } from 'zod'
import { tlToKurus, kurusToTl } from '@/lib/money'
import type {
  Invoice,
  SaveInvoicePayload,
  VatRate,
} from '@/types/invoice.types'

const lineSchema = z.object({
  productId: z.string().nullable(),
  description: z.string().trim().min(1, 'Açıklama girin'),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  unit: z.enum(['C62', 'KGM', 'MTR', 'MTK', 'SET', 'HUR', 'DAY']),
  /** TL */
  unitPrice: z.coerce.number().min(0, 'Fiyat negatif olamaz'),
  discountRate: z.coerce.number().min(0).max(100),
  // Literal union yerine refine: girdi/cikti tipi ayni kalmali (resolver).
  vatRate: z.coerce
    .number()
    .refine((rate) => [0, 1, 10, 20].includes(rate), 'Geçersiz KDV oranı'),
  vatExemptionCode: z.string().nullable(),
  withholdingCode: z.string().nullable(),
  withholdingRate: z.number().int().min(1).max(10).nullable(),
  /** TL */
  specialBase: z.number().min(0).nullable(),
  specialBaseCode: z.string().nullable(),
})

export const invoiceFormSchema = z.object({
  direction: z.enum(['satis', 'alis']),
  type: z.enum(['SATIS', 'IADE', 'TEVKIFAT', 'ISTISNA', 'OZELMATRAH']),
  customer: z
    .object({ id: z.string(), name: z.string() })
    .nullable()
    .refine(Boolean, 'Cari seçin'),
  issueDate: z.string().min(1, 'Tarih seçin'),
  dueDate: z.string(),
  currency: z.enum(['TRY', 'USD', 'EUR', 'GBP']),
  exchangeRate: z.number().positive('Kur 0’dan büyük olmalı').nullable(),
  lines: z.array(lineSchema).min(1, 'En az bir kalem ekleyin'),
  /** TL */
  discountTotal: z.coerce.number().min(0),
  workOrderId: z.string().nullable(),
  refInvoiceId: z.string().nullable(),
  note: z.string(),
})

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>
export type InvoiceLineFormValues = InvoiceFormValues['lines'][number]

export const emptyLine = (): InvoiceLineFormValues => ({
  productId: null,
  description: '',
  quantity: 1,
  unit: 'C62',
  unitPrice: 0,
  discountRate: 0,
  vatRate: 20,
  vatExemptionCode: null,
  withholdingCode: null,
  withholdingRate: null,
  specialBase: null,
  specialBaseCode: null,
})

export function toPayload(values: InvoiceFormValues): SaveInvoicePayload {
  return {
    direction: values.direction,
    type: values.type,
    customerId: values.customer!.id,
    issueDate: values.issueDate,
    dueDate: values.dueDate || null,
    currency: values.currency,
    exchangeRate: values.currency === 'TRY' ? null : values.exchangeRate,
    lines: values.lines.map((line) => ({
      ...line,
      unitPrice: tlToKurus(line.unitPrice),
      vatRate: line.vatRate as VatRate,
      specialBase:
        line.specialBase === null ? null : tlToKurus(line.specialBase),
    })),
    discountTotal: tlToKurus(values.discountTotal),
    workOrderId: values.workOrderId,
    refInvoiceId: values.refInvoiceId,
    note: values.note.trim() || null,
  }
}

export function fromInvoice(invoice: Invoice): InvoiceFormValues {
  return {
    direction: invoice.direction,
    type: invoice.type,
    customer: { id: invoice.customerId, name: invoice.party.name },
    issueDate: invoice.issueDate.slice(0, 10),
    dueDate: invoice.dueDate?.slice(0, 10) ?? '',
    currency: invoice.currency,
    exchangeRate: invoice.exchangeRate,
    lines: invoice.lines.map((line) => ({
      productId: line.productId,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: kurusToTl(line.unitPrice),
      discountRate: line.discountRate,
      vatRate: line.vatRate,
      vatExemptionCode: line.vatExemptionCode,
      withholdingCode: line.withholdingCode,
      withholdingRate: line.withholdingRate,
      specialBase:
        line.specialBase === null ? null : kurusToTl(line.specialBase),
      specialBaseCode: line.specialBaseCode,
    })),
    discountTotal: kurusToTl(invoice.discountTotal),
    workOrderId: invoice.workOrderId,
    refInvoiceId: invoice.refInvoiceId,
    note: invoice.note ?? '',
  }
}
