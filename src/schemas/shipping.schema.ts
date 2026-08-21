import { z } from 'zod'

export const createShipmentSchema = z.object({
  customerId: z.string().min(1, 'Müşteri seçin'),
  customerName: z.string().trim().min(2, 'Müşteri seçin'),
  address: z.string().trim().min(5, 'Adres en az 5 karakter olmalı'),
  packageCount: z.coerce.number().int().positive('Paket sayısı gerekli'),
  dueDate: z.string().min(1, 'Termin tarihi gerekli'),
  vehiclePlate: z.string().trim().optional().nullable(),
  driverUserId: z.string().trim().optional().nullable(),
  workOrderId: z.string().trim().optional().nullable(),
  workOrderCode: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
})

export type CreateShipmentFormValues = z.infer<typeof createShipmentSchema>
