import { z } from 'zod'
import { ACCOUNT_TYPES, CURRENCIES, TRANSACTION_TYPES } from '@/types/account.types'

/**
 * Zorunlu tek alan ad/unvan. Diger alanlar bos gecilebilir; VKN/TC girilirse
 * 10 ya da 11 hane olmali (API tarafindaki TAX_NUMBER_PATTERN ile ayni kural).
 */
export const createAccountSchema = z.object({
  name: z.string().trim().min(2, 'Ad soyad / unvan en az 2 karakter olmalı'),
  type: z.enum(ACCOUNT_TYPES, {
    errorMap: () => ({ message: 'Tip seçin' }),
  }),
  // Varsayilan TRY formun defaultValues'unda; .default() input/output tipini ayirip resolver'i bozar.
  currency: z.enum(CURRENCIES),
  phone: z.string().trim().max(30, 'Telefon en fazla 30 karakter').optional(),
  city: z.string().trim().max(100, 'Şehir en fazla 100 karakter').optional(),
  address: z.string().trim().max(300, 'Adres en fazla 300 karakter').optional(),
  taxNumber: z
    .string()
    .trim()
    .regex(/^(|\d{10}|\d{11})$/, 'VKN 10, TC kimlik numarası 11 haneli olmalı')
    .optional(),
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
