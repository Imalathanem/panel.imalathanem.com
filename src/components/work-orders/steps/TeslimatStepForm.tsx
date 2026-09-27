import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  teslimatStepSchema,
  type TeslimatStepFormValues,
} from '@/schemas/work-order-step.schema'
import type { StepFormProps } from './step-form.types'
import { stepText } from './step-data'
import { StepMemberSelect } from './StepMemberSelect'

/** Sevkiyat adımı: tek şoför (zorunlu değil) ve sevkiyat notu. */
export function TeslimatStepForm({
  formId,
  step,
  readOnly,
  onSave,
  onDirtyChange,
}: StepFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<TeslimatStepFormValues>({
    resolver: zodResolver(teslimatStepSchema),
    defaultValues: {
      driverId: stepText(step.data?.driverId),
      notes: stepText(step.data?.notes),
    },
  })

  return (
    <form
      id={formId}
      /* Kirlilik DOM change olayindan bildirilir: effect icinde setState
         kaskad render yaratir (react-hooks/set-state-in-effect). */
      onChange={() => onDirtyChange(true)}
      className="space-y-4"
      onSubmit={handleSubmit((values) =>
        onSave({
          driverId: values.driverId || null,
          notes: values.notes || null,
        }),
      )}
    >
      <Controller
        name="driverId"
        control={control}
        render={({ field }) => (
          <StepMemberSelect
            stepKey="teslimat"
            id="step-teslimat-driver"
            label="Şoför"
            addLabel="Şoför ekle"
            value={field.value ?? ''}
            onChange={(memberId) => {
              onDirtyChange(true)
              field.onChange(memberId)
            }}
            disabled={readOnly}
            error={errors.driverId?.message}
            fallbackName={stepText(step.data?.driverName)}
          />
        )}
      />
      <Controller
        name="notes"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="step-teslimat-notes">Sevkiyat notu</Label>
            <Textarea
              id="step-teslimat-notes"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              rows={3}
              disabled={readOnly}
              placeholder="Çıkış saati, araç, teslim sırasında olanlar"
            />
          </div>
        )}
      />
    </form>
  )
}
