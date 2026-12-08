import { z } from 'zod'

export const billingSchema = z.object({
  legalName: z.string().trim().min(2, 'Unvan en az 2 karakter olmalı'),
  taxNumber: z
    .string()
    .trim()
    .regex(/^(\d{10}|\d{11})$/, 'VKN 10, TCKN 11 haneli olmalı'),
  taxOffice: z.string().trim().min(2, 'Vergi dairesi girin'),
  address: z.string().trim().min(5, 'Adres girin'),
  district: z.string().trim().max(100),
  city: z.string().trim().min(2, 'İl girin'),
  phone: z.string().trim().max(30),
  email: z.union([
    z.literal(''),
    z.string().trim().email('Geçerli bir e-posta girin'),
  ]),
  iban: z.union([
    z.literal(''),
    z
      .string()
      .trim()
      .regex(/^TR\d{24}$/, 'IBAN TR ile başlayan 26 karakter olmalı'),
  ]),
  invoiceSeries: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/, 'Seri 3 büyük harf olmalı (ör. IMA)'),
})

export type BillingFormValues = z.infer<typeof billingSchema>
