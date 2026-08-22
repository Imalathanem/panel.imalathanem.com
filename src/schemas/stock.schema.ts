import { z } from 'zod'
import { STOCK_UNITS, type StockUnit } from '@/types/stock.types'

const stockFields = z.object({
  name: z.string().trim().min(2, 'Malzeme adı en az 2 karakter olmalı'),
  sku: z.string().trim().min(2, 'SKU gerekli'),
  quantity: z.coerce.number().min(0, 'Miktar 0 veya daha büyük olmalı'),
  unit: z.enum(STOCK_UNITS, {
    errorMap: () => ({ message: 'Birim seçin' }),
  }),
  units: z
    .array(z.enum(STOCK_UNITS))
    .min(1, 'En az bir birim seçin'),
  minLevel: z.coerce.number().min(0, 'Minimum seviye gerekli'),
  location: z.string().trim().max(120, 'Raf / konum en fazla 120 karakter'),
  note: z.string().trim().optional().nullable(),
})

/** Takip birimi, ürünün seçilebilir birimleri arasında olmak zorunda. */
function unitInUnits(values: { unit: StockUnit; units: StockUnit[] }): boolean {
  return values.units.includes(values.unit)
}

const UNIT_ERROR = {
  message: 'Stok takip birimi seçilen birimler arasında olmalı',
  path: ['unit'],
}

export const createStockSchema = stockFields.refine(unitInUnits, UNIT_ERROR)

export type CreateStockFormValues = z.infer<typeof createStockSchema>

export const adjustStockSchema = z.object({
  type: z.enum(['giris', 'cikis']),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  note: z.string().trim().optional().nullable(),
})

export type AdjustStockFormValues = z.infer<typeof adjustStockSchema>

/** Miktar burada yok: stok yalnizca hareket kaydiyla degisir. */
export const updateStockSchema = stockFields
  .omit({ quantity: true })
  .refine(unitInUnits, UNIT_ERROR)

export type UpdateStockFormValues = z.infer<typeof updateStockSchema>
