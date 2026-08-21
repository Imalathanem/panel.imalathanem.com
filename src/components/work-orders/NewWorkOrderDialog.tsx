import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { CustomerPicker } from '@/components/customers/CustomerPicker'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { WORK_ORDER_UNIT_LABELS } from '@/lib/work-order'
import {
  createWorkOrderSchema,
  type CreateWorkOrderFormValues,
} from '@/schemas/work-order.schema'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'
import { WORK_ORDER_UNITS } from '@/types/work-order.types'

interface NewWorkOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewWorkOrderDialog({
  open,
  onOpenChange,
}: NewWorkOrderDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateWorkOrderFormValues>({
    resolver: zodResolver(createWorkOrderSchema),
    defaultValues: {
      customerId: '',
      customerName: '',
      productName: '',
      quantity: 1,
      unit: 'adet',
      dueDate: '',
      assigneeName: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: workOrdersService.create,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['work-orders', 'list'] })
      const previousLists = queryClient.getQueriesData<WorkOrder[]>({
        queryKey: ['work-orders', 'list'],
      })

      const tempId = `temp-${crypto.randomUUID().slice(0, 8)}`
      const optimistic: WorkOrder = {
        id: tempId,
        code: 'İE-…-••••',
        customerId: payload.customerId ?? null,
        customerName: payload.customerName ?? '',
        productName: payload.productName,
        quantity: payload.quantity,
        unit: payload.unit,
        status: 'bekliyor',
        progress: 0,
        dueDate: new Date(payload.dueDate).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assigneeName: payload.assigneeName ?? null,
        note: payload.note ?? null,
        activity: [],
      }

      for (const [key, list] of previousLists) {
        if (!list) continue
        queryClient.setQueryData<WorkOrder[]>(key, [optimistic, ...list])
      }

      return { previousLists, tempId }
    },
    onError: (_error, _payload, context) => {
      if (!context) return
      for (const [key, list] of context.previousLists) {
        queryClient.setQueryData(key, list)
      }
    },
    onSuccess: (created, _payload, context) => {
      const listQueries = queryClient.getQueriesData<WorkOrder[]>({
        queryKey: ['work-orders', 'list'],
      })

      for (const [key, list] of listQueries) {
        if (!list) continue
        queryClient.setQueryData<WorkOrder[]>(
          key,
          list.map((item) => (item.id === context?.tempId ? created : item)),
        )
      }

      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
      toast.success('İş emri oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/is-emirleri/${created.id}`)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Yeni iş emri"
      description="Müşteri ve ürün bilgilerini girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            ...values,
            assigneeName: values.assigneeName || null,
            note: values.note || null,
          }),
        )}
      >
        <Controller
          name="customerId"
          control={control}
          render={({ field }) => (
            <CustomerPicker
              id="customerId"
              value={
                field.value
                  ? { id: field.value, name: getValues('customerName') }
                  : null
              }
              onChange={(customer) => {
                field.onChange(customer?.id ?? '')
                setValue('customerName', customer?.name ?? '', {
                  shouldValidate: true,
                })
              }}
              error={errors.customerId?.message ?? errors.customerName?.message}
            />
          )}
        />
        <Controller
          name="productName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="productName"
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
                id="quantity"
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
                <Label htmlFor="unit">Birim</Label>
                <Select
                  id="unit"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                >
                  {WORK_ORDER_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {WORK_ORDER_UNIT_LABELS[unit]}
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
              id="dueDate"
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
              id="assigneeName"
              label="Sorumlu (opsiyonel)"
              error={errors.assigneeName?.message}
            />
          )}
        />
        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="note">Not (opsiyonel)</Label>
              <Textarea
                id="note"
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
