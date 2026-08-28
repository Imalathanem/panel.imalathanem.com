import type { WorkOrder, WorkOrderStep } from '@/types/work-order.types'

/**
 * Adım formları kendi butonlarını çizmez: sihirbaz "Geri / Kaydet / İleri"
 * üçlüsünü tek yerde tutar ve `form={formId}` ile bu formu gönderir.
 *
 * Kirlilik DOM `change` olayından bildirilir — effect içinden setState
 * çağırmak kaskad render yaratıyor (react-hooks/set-state-in-effect).
 */
export interface StepFormProps {
  formId: string
  order: WorkOrder
  step: WorkOrderStep
  readOnly: boolean
  onSave: (payload: Record<string, unknown>) => void
  /** Kaydedilmemiş değişiklik varken sihirbaz ileri gitmeyi kilitler. */
  onDirtyChange: (dirty: boolean) => void
}
