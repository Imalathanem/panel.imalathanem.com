import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  newTempId,
  prependOptimistic,
  replaceOptimistic,
  rollbackOptimistic,
} from '@/lib/optimistic'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { CustomerPicker } from '@/components/customers/CustomerPicker'
import { ProductPicker } from '@/components/stock/ProductPicker'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  createWorkOrderSchema,
  type CreateWorkOrderFormValues,
} from '@/schemas/work-order.schema'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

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
      productId: '',
      productName: '',
      dueDate: '',
      assigneeName: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: workOrdersService.create,
    onMutate: async (payload) => {
      const tempId = newTempId()
      const optimistic: WorkOrder = {
        id: tempId,
        code: 'İE-…-••••',
        customerId: payload.customerId ?? null,
        customerName: payload.customerName ?? '',
        productId: payload.productId ?? null,
        productName: payload.productName ?? '',
        quantity: null,
        unit: null,
        status: 'bekliyor',
        progress: 0,
        dueDate: new Date(payload.dueDate).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assigneeName: payload.assigneeName ?? null,
        note: payload.note ?? null,
        quotes: [],
        approvedQuoteId: null,
        approvedAmount: null,
        activity: [],
      }

      return prependOptimistic<WorkOrder>(
        queryClient,
        ['work-orders', 'list'],
        optimistic,
      )
    },
    onError: (_error, _payload, context) => {
      rollbackOptimistic(queryClient, context)
    },
    onSuccess: (created, _payload, context) => {
      if (context) {
        replaceOptimistic<WorkOrder>(
          queryClient,
          ['work-orders', 'list'],
          context.tempId,
          created,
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
      description="Müşteri, ürün ve termin girin. Miktar ve birim iş emri açıldıktan sonra eklenir."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            customerId: values.customerId,
            customerName: values.customerName,
            productId: values.productId,
            productName: values.productName,
            dueDate: values.dueDate,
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
          name="productId"
          control={control}
          render={({ field }) => (
            <ProductPicker
              id="productId"
              value={
                field.value
                  ? {
                      id: field.value,
                      name: getValues('productName'),
                      units: [],
                    }
                  : null
              }
              onChange={(product) => {
                field.onChange(product?.id ?? '')
                setValue('productName', product?.name ?? '', {
                  shouldValidate: true,
                })
              }}
              error={errors.productId?.message ?? errors.productName?.message}
            />
          )}
        />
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
