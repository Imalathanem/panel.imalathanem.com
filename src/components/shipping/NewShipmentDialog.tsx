import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import {
  createShipmentSchema,
  type CreateShipmentFormValues,
} from '@/schemas/shipping.schema'
import { WorkOrderPicker } from '@/components/work-orders/WorkOrderPicker'
import { shippingService } from '@/services/shipping.service'
import type { Shipment } from '@/types/shipping.types'

interface NewShipmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewShipmentDialog({
  open,
  onOpenChange,
}: NewShipmentDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const driversQuery = useQuery({
    queryKey: ['shipments', 'drivers'],
    queryFn: shippingService.listDrivers,
  })

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateShipmentFormValues>({
    resolver: zodResolver(createShipmentSchema),
    defaultValues: {
      customerId: '',
      customerName: '',
      address: '',
      packageCount: 1,
      dueDate: '',
      vehiclePlate: '',
      driverUserId: '',
      workOrderId: '',
      workOrderCode: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: shippingService.create,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['shipments', 'list'] })
      const previousLists = queryClient.getQueriesData<Shipment[]>({
        queryKey: ['shipments', 'list'],
      })
      const tempId = `temp-${crypto.randomUUID().slice(0, 8)}`
      const optimistic: Shipment = {
        id: tempId,
        code: 'SV-…-••••',
        customerId: payload.customerId ?? null,
        customerName: payload.customerName ?? '',
        address: payload.address,
        packageCount: payload.packageCount,
        vehiclePlate: payload.vehiclePlate || null,
        driverUserId: payload.driverUserId ?? null,
        driverName: null,
        status: 'hazirlaniyor',
        dueDate: new Date(payload.dueDate).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        workOrderId: payload.workOrderId ?? null,
        workOrderCode: null,
        note: payload.note ?? null,
        activity: [],
      }
      for (const [key, list] of previousLists) {
        if (!list) continue
        queryClient.setQueryData<Shipment[]>(key, [optimistic, ...list])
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
      const listQueries = queryClient.getQueriesData<Shipment[]>({
        queryKey: ['shipments', 'list'],
      })
      for (const [key, list] of listQueries) {
        if (!list) continue
        queryClient.setQueryData<Shipment[]>(
          key,
          list.map((item) => (item.id === context?.tempId ? created : item)),
        )
      }
      void queryClient.invalidateQueries({ queryKey: ['shipments', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['shipments', 'list'] })
      toast.success('Sevkiyat oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/sevkiyat/${created.id}`)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Yeni sevkiyat"
      description="Müşteri ve teslimat bilgilerini girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          // workOrderCode yalnizca secicinin ekran metni; API govdesine girmez.
          createMutation.mutate({
            customerId: values.customerId,
            customerName: values.customerName,
            address: values.address,
            packageCount: values.packageCount,
            dueDate: values.dueDate,
            vehiclePlate: values.vehiclePlate || null,
            driverUserId: values.driverUserId || null,
            workOrderId: values.workOrderId || null,
            note: values.note || null,
          }),
        )}
      >
        <Controller
          name="customerId"
          control={control}
          render={({ field }) => (
            <CustomerPicker
              id="ship-customer"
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
          name="address"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="ship-address">Adres</Label>
              <Textarea
                id="ship-address"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                rows={2}
              />
              {errors.address ? (
                <p className="text-[0.8rem] text-destructive">
                  {errors.address.message}
                </p>
              ) : null}
            </div>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="packageCount"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="ship-packages"
                label="Paket sayısı"
                type="number"
                min={1}
                error={errors.packageCount?.message}
              />
            )}
          />
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="ship-due"
                label="Termin"
                type="date"
                error={errors.dueDate?.message}
              />
            )}
          />
        </div>
        <Controller
          name="vehiclePlate"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="ship-plate"
              label="Plaka (opsiyonel)"
            />
          )}
        />
        <Controller
          name="driverUserId"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="ship-driver">Şoför (opsiyonel)</Label>
              <Select
                id="ship-driver"
                value={field.value ?? ''}
                onChange={(event) => field.onChange(event.target.value)}
              >
                <option value="">Atanmadı</option>
                {driversQuery.data?.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        />
        <Controller
          name="workOrderId"
          control={control}
          render={({ field }) => (
            <WorkOrderPicker
              id="ship-wo"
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
