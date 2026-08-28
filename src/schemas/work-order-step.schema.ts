import { z } from 'zod'

/**
 * Adım şemaları backend'deki `dto/steps/*.dto.ts` dosyalarının aynasıdır.
 * Paylaşılan paket yok; ikisi elle senkron tutulur.
 *
 * Boş string "girilmedi" demek: istek gövdesine `null` olarak gider ya da
 * hiç konmaz — zorunlu alanlar burada ayrıca doğrulanır.
 */

export const olcuStepSchema = z.object({
  measuredAt: z.string().optional(),
  dimensions: z.string().trim().min(1, 'Ölçüleri girin').max(1000),
  notes: z.string().trim().max(2000).optional(),
})

export type OlcuStepFormValues = z.infer<typeof olcuStepSchema>

export const imalatStepSchema = z.object({
  assigneeId: z.string().min(1, 'Usta seçin'),
  notes: z.string().trim().max(2000).optional(),
})

export type ImalatStepFormValues = z.infer<typeof imalatStepSchema>

export const teslimatStepSchema = z.object({
  driverId: z.string().min(1, 'Şoför seçin'),
  notes: z.string().trim().max(2000).optional(),
})

export type TeslimatStepFormValues = z.infer<typeof teslimatStepSchema>

export const montajStepSchema = z.object({
  assigneeId: z.string().min(1, 'Usta seçin'),
  notes: z.string().trim().max(2000).optional(),
})

export type MontajStepFormValues = z.infer<typeof montajStepSchema>
