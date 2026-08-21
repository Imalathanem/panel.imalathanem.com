import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  createShipmentSchema,
  type CreateShipmentFormValues,
} from '@/schemas/shipping.schema'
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

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateShipmentFormValues>({
    resolver: zodResolver(createShipmentSchema),
    defaultValues: {
      customerName: '',
      address: '',
      packageCount: 1,
      dueDate: '',
      vehiclePlate: '',
      driverName: '',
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
        customerName: payload.customerName,
        address: payload.address,
        packageCount: payload.packageCount,
        vehiclePlate: payload.vehiclePlate || null,
        driverName: payload.driverName || null,
        status: 'hazirlaniyor',
        dueDate: new Date(payload.dueDate).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        workOrderCode: payload.workOrderCode || null,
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
          createMutation.mutate({
            ...values,
            vehiclePlate: values.vehiclePlate || null,
            driverName: values.driverName || null,
            workOrderCode: values.workOrderCode || null,
            note: values.note || null,
          }),
        )}
      >
        <Controller
          name="customerName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="ship-customer"
              label="Müşteri"
              error={errors.customerName?.message}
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
          name="driverName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="ship-driver"
              label="Şoför (opsiyonel)"
            />
          )}
        />
        <Controller
          name="workOrderCode"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="ship-wo"
              label="İş emri kodu (opsiyonel)"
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
