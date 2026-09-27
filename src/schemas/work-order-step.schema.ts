import { z } from 'zod'
import { STOCK_UNITS } from '@/types/stock.types'

const olcuLineSchema = z
  .object({
    productId: z.string(),
    productName: z.string().trim().min(1, 'Ürün seçin'),
    productUnits: z.array(z.enum(STOCK_UNITS)).min(1),
    productUnitPrices: z.record(z.coerce.number().min(0)),
    unit: z.enum(STOCK_UNITS),
    width: z.union([z.coerce.number().min(0), z.literal('')]),
    length: z.union([z.coerce.number().min(0), z.literal('')]),
    quantity: z.union([z.coerce.number().min(0), z.literal('')]),
    // Diger olcu alanlari gibi bos ('') tutulur; zorunluluk asagida.
    unitPrice: z.union([
      z.coerce.number().min(0, 'Birim fiyat negatif olamaz'),
      z.literal(''),
    ]),
  })
  .superRefine((line, ctx) => {
    if (line.unitPrice === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Birim fiyat girin',
        path: ['unitPrice'],
      })
    }

    if (line.unit === 'metrekare') {
      if (line.width === '' || line.width <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'En girin',
          path: ['width'],
        })
      }
      if (line.length === '' || line.length <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Boy girin',
          path: ['length'],
        })
      }
      return
    }

    if (line.unit === 'metre') {
      if (line.length === '' || line.length <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Uzunluk girin',
          path: ['length'],
        })
      }
      return
    }

    if (line.quantity === '' || line.quantity <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Miktar girin',
        path: ['quantity'],
      })
    }
  })

export const olcuStepSchema = z.object({
  measuredAt: z.string().optional(),
  lines: z.array(olcuLineSchema).min(1, 'En az bir ürün satırı girin'),
  notes: z.string().trim().max(2000).optional(),
})

export type OlcuStepFormValues = z.infer<typeof olcuStepSchema>

export const imalatStepSchema = z.object({
  assigneeIds: z.array(z.string()).max(20),
  notes: z.string().trim().max(2000).optional(),
})

export type ImalatStepFormValues = z.infer<typeof imalatStepSchema>

export const teslimatStepSchema = z.object({
  driverId: z.string().optional(),
  notes: z.string().trim().max(2000).optional(),
})

export type TeslimatStepFormValues = z.infer<typeof teslimatStepSchema>

export const montajStepSchema = z.object({
  assigneeIds: z.array(z.string()).max(20),
  notes: z.string().trim().max(2000).optional(),
})

export type MontajStepFormValues = z.infer<typeof montajStepSchema>
