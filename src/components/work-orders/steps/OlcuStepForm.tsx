import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { FileAttachments } from '@/components/files/FileAttachments'
import { FormField } from '@/components/FormField'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  olcuStepSchema,
  type OlcuStepFormValues,
} from '@/schemas/work-order-step.schema'
import type { StepFormProps } from './step-form.types'
import { toDateInput, stepText } from './step-data'

export function OlcuStepForm({
  formId,
  order,
  step,
  readOnly,
  onSave,
  onDirtyChange,
}: StepFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<OlcuStepFormValues>({
    resolver: zodResolver(olcuStepSchema),
    defaultValues: {
      measuredAt: toDateInput(step.data?.measuredAt),
      dimensions: stepText(step.data?.dimensions),
      notes: stepText(step.data?.notes),
    },
  })

  return (
    <div className="space-y-4">
      <form
        id={formId}
        /* Kirlilik DOM change olayindan bildirilir: effect icinde setState
           kaskad render yaratir (react-hooks/set-state-in-effect). */
        onChange={() => onDirtyChange(true)}
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          onSave({
            measuredAt: values.measuredAt || null,
            dimensions: values.dimensions,
            notes: values.notes || null,
          }),
        )}
      >
        <Controller
          name="measuredAt"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="step-olcu-date"
              label="Ölçü tarihi (opsiyonel)"
              type="date"
              disabled={readOnly}
              error={errors.measuredAt?.message}
            />
          )}
        />
        <Controller
          name="dimensions"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="step-olcu-dimensions">Ölçüler</Label>
              <Textarea
                id="step-olcu-dimensions"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                rows={3}
                disabled={readOnly}
                placeholder="Örn. 120x80 tezgah, 240x60 dolap"
              />
              {errors.dimensions ? (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.dimensions.message}
                </p>
              ) : null}
            </div>
          )}
        />
        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="step-olcu-notes">Not (opsiyonel)</Label>
              <Textarea
                id="step-olcu-notes"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                rows={2}
                disabled={readOnly}
              />
            </div>
          )}
        />
      </form>
      <FileAttachments
        ownerEntity="work_order"
        ownerId={order.id}
        canManage={!readOnly}
        purpose="olcu"
        heading="Ölçü fotoğrafları"
        emptyHint="Sahadan çekilen ölçü fotoğrafı veya kroki ekleyebilirsiniz. JPEG, PNG, WEBP, HEIC ve PDF."
        variant="embedded"
      />
    </div>
  )
}
