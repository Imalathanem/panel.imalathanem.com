import { z } from 'zod'

/** Sunucudaki @IsNewPassword() ile aynı kural. */
export const newPasswordField = z
  .string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .max(128, 'Şifre en fazla 128 karakter olabilir')
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d).+$/,
    'Şifre en az bir harf ve bir rakam içermelidir',
  )

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Mevcut şifrenizi girin'),
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, 'Yeni şifreyi tekrar girin'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Şifreler eşleşmiyor',
    path: ['confirmPassword'],
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

export const setMemberPasswordSchema = z.object({
  password: newPasswordField,
})

export type SetMemberPasswordFormValues = z.infer<
  typeof setMemberPasswordSchema
>
