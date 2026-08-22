import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  newTempId,
  prependOptimistic,
  replaceOptimistic,
  rollbackOptimistic,
} from '@/lib/optimistic'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { CustomerPicker } from '@/components/customers/CustomerPicker'
import { ProductPicker } from '@/components/stock/ProductPicker'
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
import type { StockUnit } from '@/types/stock.types'
import type { WorkOrder, WorkOrderUnit } from '@/types/work-order.types'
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
  // Seçilen ürünün birimleri; ürün seçilmeden önce tüm birimler listelenir.
  const [productUnits, setProductUnits] = useState<StockUnit[] | null>(null)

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
      const tempId = newTempId()
      const optimistic: WorkOrder = {
        id: tempId,
        code: 'İE-…-••••',
        customerId: payload.customerId ?? null,
        customerName: payload.customerName ?? '',
        productId: payload.productId ?? null,
        productName: payload.productName ?? '',
        quantity: payload.quantity,
        unit: payload.unit,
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
      description="Müşteri ve ürün bilgilerini girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            customerId: values.customerId,
            customerName: values.customerName,
            productId: values.productId,
            productName: values.productName,
            quantity: values.quantity,
            unit: values.unit,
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
                      units: productUnits ?? [],
                    }
                  : null
              }
              onChange={(product) => {
                field.onChange(product?.id ?? '')
                setValue('productName', product?.name ?? '', {
                  shouldValidate: true,
                })
                setProductUnits(product?.units ?? null)

                // Seçili birim yeni üründe tanımlı değilse ilk geçerli birime kay.
                const units = product?.units ?? []
                if (units.length > 0 && !units.includes(getValues('unit'))) {
                  setValue('unit', units[0] as WorkOrderUnit, {
                    shouldValidate: true,
                  })
                }
              }}
              error={errors.productId?.message ?? errors.productName?.message}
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
                <Label htmlFor="unit">Birim</Label>
                <Select
                  id="unit"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                >
                  {(productUnits ?? WORK_ORDER_UNITS).map((unit) => (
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
