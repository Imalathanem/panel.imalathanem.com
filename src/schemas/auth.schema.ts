import { z } from 'zod'
import { newPasswordField } from '@/schemas/password.schema'

const phoneSchema = z
  .string()
  .min(1, 'Telefon zorunludur')
  .regex(/^(\+90|0)?[1-9]\d{9}$/, 'Geçerli bir telefon numarası girin')

export const loginIdentityField = z
  .string()
  .trim()
  .refine(
    (value) =>
      z.string().email().safeParse(value).success ||
      /^(?:\+90|0)?5\d{9}$/.test(value),
    'Geçerli bir e-posta veya cep telefonu numarası girin',
  )

export const loginSchema = z.object({
  email: loginIdentityField,
  password: z.string().min(1, 'Şifre zorunludur'),
})

export const registerSchema = z
  .object({
    organizationName: z
      .string()
      .min(1, 'İmalathane adı zorunludur')
      .max(120, 'İmalathane adı en fazla 120 karakter olabilir'),
    name: z
      .string()
      .min(1, 'Ad soyad zorunludur')
      .max(120, 'Ad soyad en fazla 120 karakter olabilir'),
    email: z
      .string()
      .min(1, 'E-posta zorunludur')
      .email('Geçerli bir e-posta adresi girin'),
    phone: phoneSchema,
    password: newPasswordField,
    confirmPassword: z.string().min(1, 'Şifre tekrarı zorunludur'),
    acceptTerms: z.boolean().refine((value) => value, {
      message:
        'Kullanım koşullarını ve KVKK aydınlatma metnini onaylamalısınız',
    }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Şifreler eşleşmiyor',
    path: ['confirmPassword'],
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
