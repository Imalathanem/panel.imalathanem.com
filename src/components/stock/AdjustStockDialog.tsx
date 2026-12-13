import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  adjustStockSchema,
  type AdjustStockFormValues,
} from '@/schemas/stock.schema'
import { stockService } from '@/services/stock.service'

interface AdjustStockDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stockId: string
}

export function AdjustStockDialog({
  open,
  onOpenChange,
  stockId,
}: AdjustStockDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { type: 'giris', quantity: 1, note: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: AdjustStockFormValues) =>
      stockService.adjust(stockId, {
        type: values.type,
        quantity: values.quantity,
        note: values.note || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['stock', 'detail', stockId], updated)
      void queryClient.invalidateQueries({ queryKey: ['stock', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['stock', 'stats'] })
      toast.success('Stok hareketi kaydedildi')
      reset({ type: 'giris', quantity: 1, note: '' })
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Stok hareketi"
      description="Giriş veya çıkış miktarını girin."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="adj-type">Tür</Label>
              <Select
                id="adj-type"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              >
                <option value="giris">Giriş</option>
                <option value="cikis">Çıkış</option>
              </Select>
            </div>
          )}
        />
        <Controller
          name="quantity"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="adj-qty"
              label="Miktar"
              type="number"
              min={0}
              step="any"
              error={errors.quantity?.message}
            />
          )}
        />
        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="adj-note"
              label="Not (opsiyonel)"
            />
          )}
        />
        <FormError error={mutation.error} />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
