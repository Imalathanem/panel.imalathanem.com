import { z } from 'zod'
import { olcuLineGross } from '@/lib/olcu-line'
import { STOCK_UNITS } from '@/types/stock.types'

export const olcuLineShape = z.object({
  productId: z.string(),
  // Boşluk kontrolü refineMeasuredLine'da: mesaj stok/serbest kaleme göre değişir.
  productName: z.string().trim(),
  free: z.boolean(),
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
  discountType: z.enum(['tutar', 'yuzde']),
  discountValue: z.union([
    z.coerce.number().min(0, 'İskonto negatif olamaz'),
    z.literal(''),
  ]),
})

export type OlcuLineFormValues = z.infer<typeof olcuLineShape>

/**
 * Satir kurallari. Olcu adiminda fiyat opsiyonel (sahada bilinmeyebilir),
 * teklif kaleminde zorunlu. `path` teklif formunda satirin konumunu verir.
 */
export function refineMeasuredLine(
  line: OlcuLineFormValues,
  ctx: z.RefinementCtx,
  options: { priceRequired: boolean; path?: (string | number)[] },
) {
  const path = options.path ?? []
  const issue = (field: string, message: string) =>
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message,
      path: [...path, field],
    })

  if (!line.productName.trim()) {
    issue('productName', line.free ? 'Başlık girin' : 'Ürün seçin')
  }

  if (options.priceRequired && line.unitPrice === '') {
    issue('unitPrice', 'Birim fiyat girin')
  }

  if (line.discountValue !== '' && options.priceRequired) {
    if (line.discountType === 'yuzde' && line.discountValue > 100) {
      issue('discountValue', 'İskonto %100’ü aşamaz')
    } else if (
      line.discountType === 'tutar' &&
      line.discountValue > olcuLineGross(line)
    ) {
      issue('discountValue', 'İskonto satır tutarını aşamaz')
    }
  }

  if (line.unit === 'metrekare') {
    if (line.width === '' || line.width <= 0) issue('width', 'En girin')
    if (line.length === '' || line.length <= 0) issue('length', 'Boy girin')
    return
  }

  if (line.unit === 'metre') {
    if (line.length === '' || line.length <= 0) issue('length', 'Uzunluk girin')
    return
  }

  if (line.quantity === '' || line.quantity <= 0) {
    issue('quantity', 'Miktar girin')
  }
}

export const olcuLineSchema = olcuLineShape.superRefine((line, ctx) =>
  refineMeasuredLine(line, ctx, { priceRequired: false }),
)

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
