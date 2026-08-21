import { z } from 'zod'
import { PRODUCTION_UNITS } from '@/types/production.types'

export const createProductionSchema = z.object({
  productName: z.string().trim().min(2, 'Ürün adı en az 2 karakter olmalı'),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  unit: z.enum(PRODUCTION_UNITS, {
    errorMap: () => ({ message: 'Birim seçin' }),
  }),
  dueDate: z.string().min(1, 'Termin tarihi gerekli'),
  assigneeName: z.string().trim().optional().nullable(),
  workOrderId: z.string().trim().optional().nullable(),
  workOrderCode: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
})

export type CreateProductionFormValues = z.infer<typeof createProductionSchema>

/** Bagli is emri sonradan degistirilmez; yalnizca uretim alanlari duzenlenir. */
export const updateProductionSchema = createProductionSchema.omit({
  workOrderId: true,
  workOrderCode: true,
})

export type UpdateProductionFormValues = z.infer<typeof updateProductionSchema>
