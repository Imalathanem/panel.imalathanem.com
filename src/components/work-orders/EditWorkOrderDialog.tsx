import { useAuth } from '@/hooks/useAuth'
import { canViewAccounts, canViewStock } from '@/lib/permissions'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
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
  updateWorkOrderSchema,
  type UpdateWorkOrderFormValues,
} from '@/schemas/work-order.schema'
import { stockService } from '@/services/stock.service'
import { workOrdersService } from '@/services/work-orders.service'
import type { StockUnit } from '@/types/stock.types'
import type { WorkOrder, WorkOrderUnit } from '@/types/work-order.types'
import { WORK_ORDER_UNITS } from '@/types/work-order.types'

interface EditWorkOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: WorkOrder
}

/** Termin `<input type="date">` icin YYYY-MM-DD ister; girilmemisse bos. */
function toDateInput(iso: string | null): string {
  return iso ? iso.slice(0, 10) : ''
}

export function EditWorkOrderDialog({
  open,
  onOpenChange,
  order,
}: EditWorkOrderDialogProps) {
  const { profile } = useAuth()
  const canPickCustomer =
    profile?.user.role !== 'custom' || canViewAccounts(profile.user)
  const canPickProduct = canViewStock(profile?.user)
  const queryClient = useQueryClient()
  const [pickedUnits, setPickedUnits] = useState<StockUnit[] | null>(null)

  /**
   * Kayıtta ürün bağı varsa birimleri karttan okunur — kullanıcı ürünü
   * değiştirmeden de doğru birim listesini görmeli.
   */
  const productQuery = useQuery({
    queryKey: ['stock', 'detail', order.productId],
    queryFn: () => stockService.getById(order.productId as string),
    enabled: canPickProduct && open && Boolean(order.productId),
  })

  const productUnits =
    pickedUnits ??
    (productQuery.data
      ? productQuery.data.units.length
        ? productQuery.data.units
        : [productQuery.data.unit]
      : null)

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<UpdateWorkOrderFormValues>({
    resolver: zodResolver(
      updateWorkOrderSchema.superRefine((values, context) => {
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
      title: order.title ?? '',
      // Serbest metinle acilmis eski kayitlarda cari bagi yok; secim zorunlu olur.
      customerId: order.customerId ?? '',
      customerName: order.customerName,
      productId: order.productId ?? '',
      productName: order.productName,
      // Açılışta sorulmuyor: burada boş görünür, doldurulunca kayda geçer.
      quantity: order.quantity ?? '',
      unit: order.unit ?? '',
      dueDate: toDateInput(order.dueDate),
      assigneeName: order.assigneeName ?? '',
      note: order.note ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: UpdateWorkOrderFormValues) =>
      workOrdersService.update(order.id, {
        // Bos baslik "henuz girilmedi" demek; istekten cikarilir.
        title: values.title || undefined,
        customerId: canPickCustomer ? values.customerId : undefined,
        customerName:
          !canPickCustomer && !order.customerId
            ? values.customerName
            : undefined,
        productId: canPickProduct ? values.productId || undefined : undefined,
        // Ürün ve termin açılışta boş kalabilir. Boş değer "henüz girilmedi"
        // demek; null "temizle" demek olacağı için alan istekten çıkarılır.
        productName:
          canPickProduct || !order.productId
            ? values.productName || undefined
            : undefined,
        // Boş bırakmak alanı temizler: null gönderilir, eski değer kalmaz.
        quantity: values.quantity === '' ? null : values.quantity,
        unit: values.unit === '' ? null : values.unit,
        dueDate: values.dueDate || undefined,
        assigneeName: values.assigneeName || null,
        note: values.note || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['work-orders', 'detail', order.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] })
      toast.success('İş emri güncellendi')
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="İş emrini düzenle"
      description={order.code}
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
      >
        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="edit-wo-title"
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
                id="edit-wo-customer"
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
                readOnly={Boolean(order.customerId)}
                error={errors.customerName?.message}
              />
            )}
          />
        )}

        {canPickProduct ? (
          <Controller
            name="productId"
            control={control}
            render={({ field }) => (
              <ProductPicker
                id="edit-wo-product"
                value={
                  field.value
                    ? {
                        id: field.value,
                        name: getValues('productName'),
                        units: productUnits ?? [],
                        unitPrices: {},
                      }
                    : null
                }
                onChange={(product) => {
                  field.onChange(product?.id ?? '')
                  setValue('productName', product?.name ?? '', {
                    shouldValidate: true,
                  })
                  setPickedUnits(product?.units ?? null)

                  // Seçili birim yeni üründe tanımlı değilse ilk geçerli birime
                  // kay; henüz birim girilmediyse boş kalsın.
                  const units = product?.units ?? []
                  const current = getValues('unit')
                  if (current && units.length > 0 && !units.includes(current)) {
                    setValue('unit', units[0] as WorkOrderUnit, {
                      shouldValidate: true,
                    })
                  }
                }}
                legacyName={
                  !order.productId && order.productName
                    ? order.productName
                    : undefined
                }
                error={errors.productId?.message ?? errors.productName?.message}
              />
            )}
          />
        ) : (
          <Controller
            name="productName"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="work-product-name"
                label="Ürün adı"
                readOnly={Boolean(order.productId)}
                error={errors.productName?.message}
              />
            )}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="quantity"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="edit-wo-quantity"
                label="Miktar (opsiyonel)"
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
                <Label htmlFor="edit-wo-unit">Birim (opsiyonel)</Label>
                <Select
                  id="edit-wo-unit"
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value)}
                >
                  <option value="">Seçilmedi</option>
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
              id="edit-wo-due"
              label="Termin (opsiyonel)"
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
              id="edit-wo-assignee"
              label="Sorumlu (opsiyonel)"
            />
          )}
        />
        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-wo-note">Not (opsiyonel)</Label>
              <Textarea
                id="edit-wo-note"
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
