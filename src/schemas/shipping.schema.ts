import { z } from 'zod'

export const createShipmentSchema = z.object({
  customerName: z.string().trim().min(2, 'Müşteri adı en az 2 karakter olmalı'),
  address: z.string().trim().min(5, 'Adres en az 5 karakter olmalı'),
  packageCount: z.coerce.number().int().positive('Paket sayısı gerekli'),
  dueDate: z.string().min(1, 'Termin tarihi gerekli'),
  vehiclePlate: z.string().trim().optional().nullable(),
  driverName: z.string().trim().optional().nullable(),
  workOrderCode: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
})

export type CreateShipmentFormValues = z.infer<typeof createShipmentSchema>
