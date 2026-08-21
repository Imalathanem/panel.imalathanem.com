import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { STOCK_UNIT_LABELS } from '@/lib/stock'
import {
  updateStockSchema,
  type UpdateStockFormValues,
} from '@/schemas/stock.schema'
import { stockService } from '@/services/stock.service'
import type { StockItem } from '@/types/stock.types'
import { STOCK_UNITS } from '@/types/stock.types'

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
    formState: { errors },
  } = useForm<UpdateStockFormValues>({
    resolver: zodResolver(updateStockSchema),
    defaultValues: {
      name: item.name,
      sku: item.sku,
      unit: item.unit,
      minLevel: item.minLevel,
      location: item.location,
      note: item.note ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: UpdateStockFormValues) =>
      stockService.update(item.id, { ...values, note: values.note || null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['stock', 'detail', item.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      toast.success('Stok kartı güncellendi')
      onOpenChange(false)
    },
  })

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
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-stock-unit">Birim</Label>
                <Select
                  id="edit-stock-unit"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                >
                  {STOCK_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {STOCK_UNIT_LABELS[unit]}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          />
        </div>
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
