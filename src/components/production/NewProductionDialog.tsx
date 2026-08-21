import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { WorkOrderPicker } from '@/components/work-orders/WorkOrderPicker'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PRODUCTION_UNIT_LABELS } from '@/lib/production'
import {
  createProductionSchema,
  type CreateProductionFormValues,
} from '@/schemas/production.schema'
import { productionService } from '@/services/production.service'
import type { ProductionJob } from '@/types/production.types'
import { PRODUCTION_UNITS } from '@/types/production.types'

interface NewProductionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewProductionDialog({
  open,
  onOpenChange,
}: NewProductionDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateProductionFormValues>({
    resolver: zodResolver(createProductionSchema),
    defaultValues: {
      productName: '',
      quantity: 1,
      unit: 'adet',
      dueDate: '',
      assigneeName: '',
      workOrderId: '',
      workOrderCode: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: productionService.create,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['production', 'list'] })
      const previousLists = queryClient.getQueriesData<ProductionJob[]>({
        queryKey: ['production', 'list'],
      })
      const tempId = `temp-${crypto.randomUUID().slice(0, 8)}`
      const optimistic: ProductionJob = {
        id: tempId,
        code: 'ÜR-…-••••',
        productName: payload.productName,
        quantity: payload.quantity,
        unit: payload.unit,
        status: 'kuyrukta',
        progress: 0,
        dueDate: new Date(payload.dueDate).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assigneeName: payload.assigneeName ?? null,
        workOrderId: payload.workOrderId || null,
        workOrderCode: null,
        note: payload.note ?? null,
        activity: [],
      }
      for (const [key, list] of previousLists) {
        if (!list) continue
        queryClient.setQueryData<ProductionJob[]>(key, [optimistic, ...list])
      }
      return { previousLists, tempId }
    },
    onError: (_e, _p, context) => {
      if (!context) return
      for (const [key, list] of context.previousLists) {
        queryClient.setQueryData(key, list)
      }
    },
    onSuccess: (created, _p, context) => {
      const listQueries = queryClient.getQueriesData<ProductionJob[]>({
        queryKey: ['production', 'list'],
      })
      for (const [key, list] of listQueries) {
        if (!list) continue
        queryClient.setQueryData<ProductionJob[]>(
          key,
          list.map((item) => (item.id === context?.tempId ? created : item)),
        )
      }
      void queryClient.invalidateQueries({ queryKey: ['production', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['production', 'list'] })
      toast.success('Üretim emri oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/uretim/${created.id}`)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Yeni üretim emri"
      description="Ürün ve miktar bilgilerini girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          // workOrderCode yalnizca secicinin ekran metni; API govdesine girmez.
          createMutation.mutate({
            productName: values.productName,
            quantity: values.quantity,
            unit: values.unit,
            dueDate: values.dueDate,
            assigneeName: values.assigneeName || null,
            workOrderId: values.workOrderId || null,
            note: values.note || null,
          }),
        )}
      >
        <Controller
          name="productName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="prod-productName"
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
                id="prod-quantity"
                label="Miktar"
                type="number"
                min={1}
                error={errors.quantity?.message}
              />
            )}
          />
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="prod-unit">Birim</Label>
                <Select
                  id="prod-unit"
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
              id="prod-dueDate"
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
              id="prod-assignee"
              label="Sorumlu (opsiyonel)"
            />
          )}
        />
        <Controller
          name="workOrderId"
          control={control}
          render={({ field }) => (
            <WorkOrderPicker
              id="prod-wo"
              value={
                field.value
                  ? { id: field.value, code: getValues('workOrderCode') ?? '' }
                  : null
              }
              onChange={(order) => {
                field.onChange(order?.id ?? '')
                setValue('workOrderCode', order?.code ?? '')
              }}
            />
          )}
        />
        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="prod-note">Not (opsiyonel)</Label>
              <Textarea
                id="prod-note"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                rows={2}
              />
            </div>
          )}
        />
        <FormError error={createMutation.error} />
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Oluşturuluyor...' : 'Oluştur'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
