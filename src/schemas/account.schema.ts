import { z } from 'zod'
import { ACCOUNT_TYPES, TRANSACTION_TYPES } from '@/types/account.types'

export const createAccountSchema = z.object({
  name: z.string().trim().min(2, 'Unvan en az 2 karakter olmalı'),
  type: z.enum(ACCOUNT_TYPES, {
    errorMap: () => ({ message: 'Tip seçin' }),
  }),
  phone: z.string().trim().min(10, 'Telefon gerekli'),
  city: z.string().trim().min(2, 'Şehir gerekli'),
  note: z.string().trim().optional().nullable(),
})

export type CreateAccountFormValues = z.infer<typeof createAccountSchema>

export const addTransactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount: z.coerce.number().positive('Tutar 0’dan büyük olmalı'),
  note: z.string().trim().optional().nullable(),
})

export type AddTransactionFormValues = z.infer<typeof addTransactionSchema>

export const updateAccountSchema = createAccountSchema

export type UpdateAccountFormValues = z.infer<typeof updateAccountSchema>
