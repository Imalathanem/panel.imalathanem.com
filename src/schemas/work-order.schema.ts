import { z } from 'zod'
import { WORK_ORDER_UNITS } from '@/types/work-order.types'

export const createWorkOrderSchema = z.object({
  customerId: z.string().min(1, 'Müşteri seçin'),
  customerName: z.string().trim().min(2, 'Müşteri seçin'),
  productName: z.string().trim().min(2, 'Ürün adı en az 2 karakter olmalı'),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  unit: z.enum(WORK_ORDER_UNITS, {
    errorMap: () => ({ message: 'Birim seçin' }),
  }),
  dueDate: z.string().min(1, 'Termin tarihi gerekli'),
  assigneeName: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
})

export type CreateWorkOrderFormValues = z.infer<typeof createWorkOrderSchema>

export const updateWorkOrderSchema = createWorkOrderSchema

export type UpdateWorkOrderFormValues = z.infer<typeof updateWorkOrderSchema>
