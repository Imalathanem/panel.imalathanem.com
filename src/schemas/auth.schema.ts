import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d).+$/,
    'Şifre en az bir harf ve bir rakam içermelidir',
  )

const phoneSchema = z
  .string()
  .min(1, 'Telefon zorunludur')
  .regex(
    /^(\+90|0)?[1-9]\d{9}$/,
    'Geçerli bir telefon numarası girin',
  )

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta zorunludur')
    .email('Geçerli bir e-posta adresi girin'),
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
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Şifre tekrarı zorunludur'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Şifreler eşleşmiyor',
    path: ['confirmPassword'],
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
