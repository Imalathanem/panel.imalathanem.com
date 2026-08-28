import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  imalatStepSchema,
  type ImalatStepFormValues,
} from '@/schemas/work-order-step.schema'
import type { StepFormProps } from './step-form.types'
import { stepText } from './step-data'
import { StepMemberSelect } from './StepMemberSelect'

/**
 * Üretim adımı iki şey sorar: işi yapacak usta ve üretim süreci notu.
 * Ürün, miktar, birim ve termin iş emri düzenleme formunda girilir.
 */
export function ImalatStepForm({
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
  } = useForm<ImalatStepFormValues>({
    resolver: zodResolver(imalatStepSchema),
    defaultValues: {
      assigneeId: stepText(step.data?.assigneeId),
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
          assigneeId: values.assigneeId,
          notes: values.notes || null,
        }),
      )}
    >
      <Controller
        name="assigneeId"
        control={control}
        render={({ field }) => (
          <StepMemberSelect
            stepKey="imalat"
            id="step-imalat-assignee"
            label="Usta"
            value={field.value ?? ''}
            onChange={(memberId) => {
              onDirtyChange(true)
              field.onChange(memberId)
            }}
            disabled={readOnly}
            error={errors.assigneeId?.message}
            fallbackName={stepText(step.data?.assigneeName)}
          />
        )}
      />
      <Controller
        name="notes"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="step-imalat-notes">Üretim notu</Label>
            <Textarea
              id="step-imalat-notes"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              rows={3}
              disabled={readOnly}
              placeholder="Üretim sürecinde olan biten"
            />
          </div>
        )}
      />
    </form>
  )
}
