import { useAuth } from '@/hooks/useAuth'
import { canViewAccounts } from '@/lib/permissions'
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
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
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

/**
 * Açılışta yalnızca başlık ve müşteri sorulur. Ürün, termin, miktar ve
 * sorumlu iş emri açıldıktan sonra detay ekranından girilir.
 */
export function NewWorkOrderDialog({
  open,
  onOpenChange,
}: NewWorkOrderDialogProps) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const canPickCustomer =
    profile?.user.role !== 'custom' || canViewAccounts(profile.user)
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateWorkOrderFormValues>({
    resolver: zodResolver(
      createWorkOrderSchema.superRefine((values, context) => {
        if (canPickCustomer && !values.customerId) {
          context.addIssue({
            code: 'custom',
            path: ['customerId'],
            message: 'Müşteri seçin',
          })
        }
      }),
    ),
    defaultValues: {
      title: '',
      customerId: '',
      customerName: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: workOrdersService.create,
    onMutate: async (payload) => {
      const tempId = newTempId()
      const optimistic: WorkOrder = {
        id: tempId,
        code: 'İE-…-••••',
        title: payload.title,
        customerId: payload.customerId ?? null,
        customerName: payload.customerName ?? '',
        productId: null,
        productName: '',
        quantity: null,
        unit: null,
        status: 'bekliyor',
        progress: 0,
        dueDate: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assigneeName: null,
        note: null,
        quotes: [],
        approvedQuoteId: null,
        approvedAmount: null,
        // Adimlar sunucuda acilista kopyalanir; iyimser kayitta henuz yok.
        steps: [],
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
      description="Başlık ve müşteri bilgilerini girin. Ürün, termin ve miktar iş emri açıldıktan sonra adımlar ilerledikçe girilir."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            title: values.title,
            customerId: canPickCustomer ? values.customerId : undefined,
            customerName: values.customerName,
          }),
        )}
      >
        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="title"
              label="Başlık"
              placeholder="Örn. Mutfak dolabı montajı"
              autoComplete="off"
              error={errors.title?.message}
            />
          )}
        />

        {canPickCustomer ? (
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
                error={
                  errors.customerId?.message ?? errors.customerName?.message
                }
              />
            )}
          />
        ) : (
          <Controller
            name="customerName"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="work-customer-name"
                label="Müşteri adı"
                error={errors.customerName?.message}
              />
            )}
          />
        )}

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
