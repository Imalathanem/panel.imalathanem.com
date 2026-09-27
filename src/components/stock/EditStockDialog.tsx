import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { UnitPicker } from '@/components/stock/UnitPicker'
import { UnitPricePicker } from '@/components/stock/UnitPricePicker'
import { syncUnitPricesForUnits } from '@/lib/stock'
import {
  updateStockSchema,
  type UpdateStockFormValues,
} from '@/schemas/stock.schema'
import { stockService } from '@/services/stock.service'
import type { StockItem, StockUnit } from '@/types/stock.types'

interface EditStockDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: StockItem
}

export function EditStockDialog({
  open,
  onOpenChange,
  item,
}: EditStockDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<UpdateStockFormValues>({
    resolver: zodResolver(updateStockSchema),
    defaultValues: {
      name: item.name,
      sku: item.sku,
      unit: item.unit,
      units: item.units,
      minLevel: item.minLevel,
      location: item.location,
      note: item.note ?? '',
      unitPrices: item.unitPrices ?? {},
    },
  })

  const units = useWatch({ control, name: 'units' })
  const unit = useWatch({ control, name: 'unit' })
  const unitPrices = useWatch({ control, name: 'unitPrices' }) ?? {}

  const syncUnits = (nextUnits: StockUnit[]) => {
    setValue('units', nextUnits, { shouldValidate: true })
    setValue(
      'unitPrices',
      syncUnitPricesForUnits(nextUnits, getValues('unitPrices')),
      { shouldValidate: true },
    )
  }

  const updateMutation = useMutation({
    mutationFn: (values: UpdateStockFormValues) =>
      stockService.update(item.id, {
        name: values.name,
        sku: values.sku,
        unit: values.unit,
        units: values.units,
        minLevel: values.minLevel,
        location: values.location,
        note: values.note || null,
        unitPrices: values.unitPrices,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['stock', 'detail', item.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      toast.success('Stok kartı güncellendi')
      onOpenChange(false)
    },
  })

  const unitPriceErrors = errors.unitPrices as
    | Partial<Record<StockUnit, { message?: string }>>
    | undefined

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Stok kartını düzenle"
      description={`${item.code} · miktar yalnızca hareketle değişir`}
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="edit-stock-name"
              label="Malzeme adı"
              error={errors.name?.message}
            />
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="sku"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="edit-stock-sku"
                label="SKU"
                error={errors.sku?.message}
              />
            )}
          />
        </div>

        <UnitPicker
          idPrefix="edit-stock"
          units={units}
          unit={unit}
          onUnitsChange={syncUnits}
          onUnitChange={(unit) =>
            setValue('unit', unit, { shouldValidate: true })
          }
          unitsError={errors.units?.message}
          unitError={errors.unit?.message}
        />

        <Controller
          name="unitPrices"
          control={control}
          render={({ field }) => (
            <UnitPricePicker
              idPrefix="edit-stock"
              units={units}
              unitPrices={unitPrices}
              errors={Object.fromEntries(
                units.map((item) => [
                  item,
                  unitPriceErrors?.[item]?.message,
                ]),
              )}
              onUnitPriceChange={(unit, value) => {
                field.onChange({ ...field.value, [unit]: value })
              }}
            />
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="minLevel"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="edit-stock-min"
                label="Kritik seviye"
                type="number"
                min={0}
                step="any"
                error={errors.minLevel?.message}
              />
            )}
          />
          <Controller
            name="location"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="edit-stock-location"
                label="Raf / konum"
                error={errors.location?.message}
              />
            )}
          />
        </div>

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
