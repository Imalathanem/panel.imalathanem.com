import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  updateShipmentSchema,
  type UpdateShipmentFormValues,
} from '@/schemas/shipping.schema'
import { shippingService } from '@/services/shipping.service'
import type { Shipment } from '@/types/shipping.types'

interface EditShipmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipment: Shipment
}

export function EditShipmentDialog({
  open,
  onOpenChange,
  shipment,
}: EditShipmentDialogProps) {
  const queryClient = useQueryClient()

  const driversQuery = useQuery({
    queryKey: ['shipments', 'drivers'],
    queryFn: shippingService.listDrivers,
  })

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateShipmentFormValues>({
    resolver: zodResolver(updateShipmentSchema),
    defaultValues: {
      address: shipment.address,
      packageCount: shipment.packageCount,
      dueDate: shipment.dueDate.slice(0, 10),
      vehiclePlate: shipment.vehiclePlate ?? '',
      driverUserId: shipment.driverUserId ?? '',
      note: shipment.note ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: UpdateShipmentFormValues) =>
      shippingService.update(shipment.id, {
        address: values.address,
        packageCount: values.packageCount,
        dueDate: values.dueDate,
        vehiclePlate: values.vehiclePlate || null,
        driverUserId: values.driverUserId || null,
        note: values.note || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['shipments', 'detail', shipment.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['shipments'] })
      toast.success('Sevkiyat güncellendi')
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Sevkiyatı düzenle"
      description={`${shipment.code} · ${shipment.customerName}`}
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
      >
        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-ship-address">Adres</Label>
              <Textarea
                id="edit-ship-address"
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
                id="edit-ship-packages"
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
                id="edit-ship-due"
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
              id="edit-ship-plate"
              label="Plaka (opsiyonel)"
            />
          )}
        />
        <Controller
          name="driverUserId"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-ship-driver">Şoför (opsiyonel)</Label>
              <Select
                id="edit-ship-driver"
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
