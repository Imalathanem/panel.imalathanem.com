import { z } from 'zod'
import { sumOlcuLineTotals } from '@/lib/olcu-line'
import {
  olcuLineShape,
  type OlcuLineFormValues,
  refineMeasuredLine,
} from '@/schemas/work-order-step.schema'
import { QUOTE_VAT_RATES, WORK_ORDER_UNITS } from '@/types/work-order.types'

/**
 * Açılışta başlık ve müşteri sorulur. Ürün, termin, miktar, birim, sorumlu ve
 * not iş emri açıldıktan sonra süreç adımları ilerledikçe düzenleme
 * ekranından girilir.
 */
export const createWorkOrderSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Başlık en az 2 karakter olmalı')
    .max(200, 'Başlık en fazla 200 karakter'),
  customerId: z.string().min(1, 'Müşteri seçin'),
  customerName: z.string().trim().min(2, 'Müşteri seçin'),
})

export type CreateWorkOrderFormValues = z.infer<typeof createWorkOrderSchema>

/**
 * Düzenleme şeması açılış şemasını genişletmez: açılışta sorulmayan alanların
 * tamamı burada yaşar. Hiçbiri zorunlu değil — iş emri müşteri ile açılır,
 * kalanlar zamanla dolar, kullanıcı yalnızca bildiği alanı kaydedebilmeli.
 * Boş string "henüz girilmedi" demek; istek gövdesine hiç konmaz.
 */
export const updateWorkOrderSchema = z.object({
  // Baslik acilista zorunlu; alan oncesi acilmis eski kayitlarda bos olabilir,
  // duzenlemede bos birakilabilsin diye burada zorunlu degil.
  title: z.union([
    z.literal(''),
    z
      .string()
      .trim()
      .min(2, 'Başlık en az 2 karakter olmalı')
      .max(200, 'Başlık en fazla 200 karakter'),
  ]),
  customerId: z.string().min(1, 'Müşteri seçin'),
  customerName: z.string().trim().min(2, 'Müşteri seçin'),
  productId: z.string().optional(),
  productName: z.union([
    z.literal(''),
    z.string().trim().min(2, 'Ürün adı en az 2 karakter olmalı'),
  ]),
  dueDate: z.string(),
  assigneeName: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
  // Boş string "girilmedi" demek. Mesajlar dal üzerinde tanımlı: zod union
  // hatasında dalın kendi metnini yüzeye çıkarır, union seviyesindekini değil.
  quantity: z.union([
    z.literal(''),
    z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  ]),
  unit: z.union([
    z.literal(''),
    z.enum(WORK_ORDER_UNITS, {
      errorMap: () => ({ message: 'Geçersiz birim' }),
    }),
  ]),
})

export type UpdateWorkOrderFormValues = z.infer<typeof updateWorkOrderSchema>

/**
 * Teklif iki biçimde girilir: ölçüden gelen kalemlerle ya da tek tutarla.
 * Kalem kuralları yalnızca kalemli biçimde uygulanır (biçim değişince
 * gizli kalan satırlar formu kilitlemesin).
 */
export const createQuoteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(200, 'Başlık en fazla 200 karakter')
      .optional(),
    mode: z.enum(['kalemli', 'tutar']),
    // Satır kuralları aşağıda yalnızca kalemli biçimde işletilir.
    lines: z.array(z.custom<OlcuLineFormValues>()),
    amount: z.union([z.coerce.number().min(0), z.literal('')]),
    discountType: z.enum(['tutar', 'yuzde']),
    discount: z.union([
      z.coerce.number().min(0, 'İskonto negatif olamaz'),
      z.literal(''),
    ]),
    vatRate: z.coerce
      .number()
      .refine(
        (value) => (QUOTE_VAT_RATES as readonly number[]).includes(value),
        {
          message: 'Geçersiz KDV oranı',
        },
      ),
    validUntil: z.string().optional().nullable(),
    note: z
      .string()
      .trim()
      .max(1000, 'Not en fazla 1000 karakter')
      .optional()
      .nullable(),
  })
  .superRefine((values, ctx) => {
    let subtotal: number
    if (values.mode === 'kalemli') {
      if (values.lines.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'En az bir kalem girin',
          path: ['lines'],
        })
      }
      values.lines.forEach((line, index) => {
        const parsed = olcuLineShape.safeParse(line)
        if (!parsed.success) {
          parsed.error.issues.forEach((issue) =>
            ctx.addIssue({ ...issue, path: ['lines', index, ...issue.path] }),
          )
          return
        }
        refineMeasuredLine(parsed.data, ctx, {
          priceRequired: true,
          path: ['lines', index],
        })
      })
      subtotal = sumOlcuLineTotals(values.lines)
    } else {
      subtotal = values.amount === '' ? 0 : values.amount
      if (subtotal <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tutar 0’dan büyük olmalı',
          path: ['amount'],
        })
      }
    }

    const discount = values.discount === '' ? 0 : values.discount
    if (
      values.discountType === 'yuzde' ? discount > 100 : discount > subtotal
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          values.discountType === 'yuzde'
            ? 'İskonto %100’ü aşamaz'
            : 'İskonto ara toplamdan büyük olamaz',
        path: ['discount'],
      })
    }
  })

export type CreateQuoteFormValues = z.infer<typeof createQuoteSchema>
