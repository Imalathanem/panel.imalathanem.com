import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  newTempId,
  prependOptimistic,
  replaceOptimistic,
  rollbackOptimistic,
} from '@/lib/optimistic'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { UnitPicker } from '@/components/stock/UnitPicker'
import { UnitPricePicker } from '@/components/stock/UnitPricePicker'
import { syncUnitPricesForUnits, STOCK_UNIT_LABELS } from '@/lib/stock'
import {
  createStockSchema,
  type CreateStockFormValues,
} from '@/schemas/stock.schema'
import { stockService } from '@/services/stock.service'
import type { StockItem, StockUnit } from '@/types/stock.types'

interface NewStockDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewStockDialog({ open, onOpenChange }: NewStockDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateStockFormValues>({
    resolver: zodResolver(createStockSchema),
    defaultValues: {
      name: '',
      sku: '',
      quantity: 0,
      unit: 'adet',
      units: ['adet'],
      minLevel: 10,
      unitPrices: { adet: 0 },
      location: '',
      note: '',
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

  const createMutation = useMutation({
    mutationFn: stockService.create,
    onMutate: async (payload) => {
      const tempId = newTempId()
      const optimistic: StockItem = {
        id: tempId,
        code: 'SK-••••',
        name: payload.name,
        sku: payload.sku,
        quantity: payload.quantity,
        unit: payload.unit,
        units: payload.units,
        minLevel: payload.minLevel,
        location: payload.location,
        unitPrices: payload.unitPrices,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        note: payload.note ?? null,
        movements: [],
      }
      return prependOptimistic<StockItem>(
        queryClient,
        ['stock', 'list'],
        optimistic,
      )
    },
    onError: (_error, _payload, context) => {
      rollbackOptimistic(queryClient, context)
    },
    onSuccess: (created, _p, context) => {
      if (context) {
        replaceOptimistic<StockItem>(
          queryClient,
          ['stock', 'list'],
          context.tempId,
          created,
        )
      }
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      toast.success('Stok kartı oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/stok/${created.id}`)
    },
  })

  const unitPriceErrors = errors.unitPrices as
    | Partial<Record<StockUnit, { message?: string }>>
    | undefined

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Yeni stok kartı"
      description="Malzeme ve başlangıç miktarını girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            name: values.name,
            sku: values.sku,
            quantity: values.quantity,
            unit: values.unit,
            units: values.units,
            minLevel: values.minLevel,
            location: values.location,
            note: values.note || null,
            unitPrices: values.unitPrices,
          }),
        )}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="stock-name"
              label="Malzeme"
              error={errors.name?.message}
            />
          )}
        />
        <Controller
          name="sku"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="stock-sku"
              label="SKU"
              error={errors.sku?.message}
            />
          )}
        />
        <UnitPicker
          idPrefix="stock"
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
              idPrefix="stock"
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
            name="quantity"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="stock-qty"
                label={`Başlangıç stoku (${STOCK_UNIT_LABELS[unit]})`}
                type="number"
                min={0}
                step="any"
                error={errors.quantity?.message}
              />
            )}
          />
          <Controller
            name="minLevel"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="stock-min"
                label="Min. seviye"
                type="number"
                min={0}
                step="any"
                error={errors.minLevel?.message}
              />
            )}
          />
        </div>

        <Controller
          name="location"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="stock-loc"
              label="Raf / konum"
              error={errors.location?.message}
            />
          )}
        />
        <FormError error={createMutation.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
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
