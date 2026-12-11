import { z } from 'zod'

export const createMemberSchema = z.object({
  name: z
    .string()
    .min(1, 'Ad soyad zorunludur')
    .max(120, 'Ad soyad en fazla 120 karakter olabilir'),
  email: z
    .string()
    .trim()
    .email('Geçerli bir e-posta adresi girin')
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .regex(/^(\+90|0)?[1-9]\d{9}$/, 'Geçerli bir telefon numarası girin')
    .or(z.literal('')),
  role: z.string().min(1, 'Rol seçin'),
})

export type CreateMemberFormValues = z.infer<typeof createMemberSchema>

/** Adım formundan üye: rol sunucuda :key'den türer. */
export const createStepMemberSchema = createMemberSchema.omit({ role: true })

export type CreateStepMemberFormValues = z.infer<typeof createStepMemberSchema>
