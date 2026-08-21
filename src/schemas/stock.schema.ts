import { z } from 'zod'
import { STOCK_UNITS } from '@/types/stock.types'

export const createStockSchema = z.object({
  name: z.string().trim().min(2, 'Malzeme adı en az 2 karakter olmalı'),
  sku: z.string().trim().min(2, 'SKU gerekli'),
  quantity: z.coerce.number().min(0, 'Miktar 0 veya daha büyük olmalı'),
  unit: z.enum(STOCK_UNITS, {
    errorMap: () => ({ message: 'Birim seçin' }),
  }),
  minLevel: z.coerce.number().min(0, 'Minimum seviye gerekli'),
  location: z.string().trim().min(1, 'Raf / konum gerekli'),
  note: z.string().trim().optional().nullable(),
})

export type CreateStockFormValues = z.infer<typeof createStockSchema>

export const adjustStockSchema = z.object({
  type: z.enum(['giris', 'cikis']),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  note: z.string().trim().optional().nullable(),
})

export type AdjustStockFormValues = z.infer<typeof adjustStockSchema>

/** Miktar burada yok: stok yalnizca hareket kaydiyla degisir. */
export const updateStockSchema = createStockSchema.omit({ quantity: true })

export type UpdateStockFormValues = z.infer<typeof updateStockSchema>
