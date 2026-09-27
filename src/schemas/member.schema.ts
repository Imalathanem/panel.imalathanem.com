import { z } from 'zod'
import { MEMBER_ROLES } from '@/lib/process'

export const createMemberSchema = z.object({
  name: z
    .string()
    .min(1, 'Ad soyad zorunludur')
    .max(120, 'Ad soyad en fazla 120 karakter olabilir'),
  email: z
    .string()
    .min(1, 'E-posta zorunludur')
    .email('Geçerli bir e-posta adresi girin'),
  phone: z
    .string()
    .min(1, 'Telefon zorunludur')
    .regex(/^(\+90|0)?[1-9]\d{9}$/, 'Geçerli bir telefon numarası girin'),
  password: z
    .string()
    .min(8, 'Şifre en az 8 karakter olmalıdır')
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      'Şifre en az bir harf ve bir rakam içermelidir',
    ),
  role: z.enum(MEMBER_ROLES, {
    errorMap: () => ({ message: 'Geçersiz rol' }),
  }),
})

export type CreateMemberFormValues = z.infer<typeof createMemberSchema>

/** Adım formundan üye: rol sunucuda :key'den türer. */
export const createStepMemberSchema = createMemberSchema.omit({ role: true })

export type CreateStepMemberFormValues = z.infer<typeof createStepMemberSchema>
