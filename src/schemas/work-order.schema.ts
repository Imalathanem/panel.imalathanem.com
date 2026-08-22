import { z } from 'zod'
import { WORK_ORDER_UNITS } from '@/types/work-order.types'

export const createWorkOrderSchema = z.object({
  customerId: z.string().min(1, 'Müşteri seçin'),
  customerName: z.string().trim().min(2, 'Müşteri seçin'),
  /** Ürün stok kartından seçilir; ad karttan gelir. */
  productId: z.string().min(1, 'Ürün seçin'),
  productName: z.string().trim().min(2, 'Ürün seçin'),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  unit: z.enum(WORK_ORDER_UNITS, {
    errorMap: () => ({ message: 'Birim seçin' }),
  }),
  dueDate: z.string().min(1, 'Termin tarihi gerekli'),
  assigneeName: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
})

export type CreateWorkOrderFormValues = z.infer<typeof createWorkOrderSchema>

/**
 * Düzenlemede ürün bağı zorunlu değil: serbest metinle açılmış eski iş
 * emirlerinde stok kartı yok, kullanıcı yalnızca notu düzeltmek isteyebilir.
 */
export const updateWorkOrderSchema = createWorkOrderSchema.extend({
  productId: z.string().optional(),
})

export type UpdateWorkOrderFormValues = z.infer<typeof updateWorkOrderSchema>

export const createQuoteSchema = z.object({
  title: z.string().trim().max(200, 'Başlık en fazla 200 karakter').optional(),
  amount: z.coerce.number().positive('Tutar 0’dan büyük olmalı'),
  validUntil: z.string().optional().nullable(),
  note: z.string().trim().max(1000, 'Not en fazla 1000 karakter').optional().nullable(),
})

export type CreateQuoteFormValues = z.infer<typeof createQuoteSchema>
