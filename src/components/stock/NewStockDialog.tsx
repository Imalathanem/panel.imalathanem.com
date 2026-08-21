import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { STOCK_UNIT_LABELS } from '@/lib/stock'
import {
  createStockSchema,
  type CreateStockFormValues,
} from '@/schemas/stock.schema'
import { stockService } from '@/services/stock.service'
import type { StockItem } from '@/types/stock.types'
import { STOCK_UNITS } from '@/types/stock.types'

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
    formState: { errors },
  } = useForm<CreateStockFormValues>({
    resolver: zodResolver(createStockSchema),
    defaultValues: {
      name: '',
      sku: '',
      quantity: 0,
      unit: 'adet',
      minLevel: 10,
      location: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: stockService.create,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['stock', 'list'] })
      const previousLists = queryClient.getQueriesData<StockItem[]>({
        queryKey: ['stock', 'list'],
      })
      const tempId = `temp-${crypto.randomUUID().slice(0, 8)}`
      const optimistic: StockItem = {
        id: tempId,
        code: 'SK-••••',
        name: payload.name,
        sku: payload.sku,
        quantity: payload.quantity,
        unit: payload.unit,
        minLevel: payload.minLevel,
        location: payload.location,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        note: payload.note ?? null,
        movements: [],
      }
      for (const [key, list] of previousLists) {
        if (!list) continue
        queryClient.setQueryData<StockItem[]>(key, [optimistic, ...list])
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
      const listQueries = queryClient.getQueriesData<StockItem[]>({
        queryKey: ['stock', 'list'],
      })
      for (const [key, list] of listQueries) {
        if (!list) continue
        queryClient.setQueryData<StockItem[]>(
          key,
          list.map((item) => (item.id === context?.tempId ? created : item)),
        )
      }
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      toast.success('Stok kartı oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/stok/${created.id}`)
    },
  })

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
          createMutation.mutate({ ...values, note: values.note || null }),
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="quantity"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="stock-qty"
                label="Miktar"
                type="number"
                min={0}
                error={errors.quantity?.message}
              />
            )}
          />
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="stock-unit">Birim</Label>
                <Select
                  id="stock-unit"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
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
                id="stock-min"
                label="Min. seviye"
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
                id="stock-loc"
                label="Raf / konum"
                error={errors.location?.message}
              />
            )}
          />
        </div>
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
