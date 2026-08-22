import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PRODUCTION_UNIT_LABELS } from '@/lib/production'
import {
  updateProductionSchema,
  type UpdateProductionFormValues,
} from '@/schemas/production.schema'
import { productionService } from '@/services/production.service'
import type { ProductionJob } from '@/types/production.types'
import { PRODUCTION_UNITS } from '@/types/production.types'

interface EditProductionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  job: ProductionJob
}

export function EditProductionDialog({
  open,
  onOpenChange,
  job,
}: EditProductionDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateProductionFormValues>({
    resolver: zodResolver(updateProductionSchema),
    defaultValues: {
      productName: job.productName,
      quantity: job.quantity,
      unit: job.unit,
      dueDate: job.dueDate.slice(0, 10),
      assigneeName: job.assigneeName ?? '',
      note: job.note ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: UpdateProductionFormValues) =>
      productionService.update(job.id, {
        productName: values.productName,
        quantity: values.quantity,
        unit: values.unit,
        dueDate: values.dueDate,
        assigneeName: values.assigneeName || null,
        note: values.note || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['production', 'detail', job.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['production'] })
      toast.success('Üretim emri güncellendi')
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Üretim emrini düzenle"
      description={job.code}
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
      >
        <Controller
          name="productName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="edit-prod-name"
              label="Ürün"
              error={errors.productName?.message}
            />
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="quantity"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="edit-prod-quantity"
                label="Miktar"
                type="number"
                min={0}
                step="any"
                error={errors.quantity?.message}
              />
            )}
          />
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-prod-unit">Birim</Label>
                <Select
                  id="edit-prod-unit"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                >
                  {PRODUCTION_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {PRODUCTION_UNIT_LABELS[unit]}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          />
        </div>
        <Controller
          name="dueDate"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="edit-prod-due"
              label="Termin"
              type="date"
              error={errors.dueDate?.message}
            />
          )}
        />
        <Controller
          name="assigneeName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="edit-prod-assignee"
              label="Sorumlu (opsiyonel)"
            />
          )}
        />
        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-prod-note">Not (opsiyonel)</Label>
              <Textarea
                id="edit-prod-note"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                rows={3}
              />
            </div>
          )}
        />

        <FormError error={updateMutation.error} />

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
