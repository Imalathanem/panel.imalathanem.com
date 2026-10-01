import { zodResolver } from '@hookform/resolvers/zod'
import {
  type Control,
  Controller,
  type FieldErrors,
  type UseFormSetValue,
  useForm,
} from 'react-hook-form'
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
import { type MeasuredLinesForm, OlcuLineEditor } from './OlcuLineEditor'
import { parseOlcuLinesFromStep, serializeOlcuLine } from '@/lib/olcu-line'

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
    setValue,
    formState: { errors },
  } = useForm<OlcuStepFormValues>({
    resolver: zodResolver(olcuStepSchema),
    defaultValues: {
      measuredAt: toDateInput(step.data?.measuredAt),
      lines: parseOlcuLinesFromStep(step.data),
      notes: stepText(step.data?.notes),
    },
  })

  const legacyDimensions =
    typeof step.data?.dimensions === 'string' &&
    step.data.dimensions.trim().length > 0
      ? step.data.dimensions
      : null

  return (
    <div className="space-y-4">
      <form
        id={formId}
        onChange={() => onDirtyChange(true)}
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          onSave({
            measuredAt: values.measuredAt || null,
            lines: values.lines.map(serializeOlcuLine),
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

        {legacyDimensions &&
        (!Array.isArray(step.data?.lines) || step.data.lines.length === 0) ? (
          <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            Eski kayıt özeti: {legacyDimensions}
          </p>
        ) : null}

        <OlcuLineEditor
          control={control as unknown as Control<MeasuredLinesForm>}
          setValue={setValue as unknown as UseFormSetValue<MeasuredLinesForm>}
          errors={errors as FieldErrors<MeasuredLinesForm>}
          readOnly={readOnly}
          onDirtyChange={onDirtyChange}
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
