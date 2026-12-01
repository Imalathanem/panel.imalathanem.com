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
import { TRANSACTION_TYPE_LABELS } from '@/lib/accounts'
import type { Currency } from '@/types/account.types'
import {
  addTransactionSchema,
  type AddTransactionFormValues,
} from '@/schemas/account.schema'
import { accountsService } from '@/services/accounts.service'
import { TRANSACTION_TYPES } from '@/types/account.types'

interface AddTransactionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  currency: Currency
}

export function AddTransactionDialog({
  open,
  onOpenChange,
  accountId,
  currency,
}: AddTransactionDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddTransactionFormValues>({
    resolver: zodResolver(addTransactionSchema),
    defaultValues: { type: 'tahsilat', amount: 1000, note: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: AddTransactionFormValues) =>
      accountsService.addTransaction(accountId, {
        type: values.type,
        amount: values.amount,
        note: values.note || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['accounts', 'detail', accountId], updated)
      void queryClient.invalidateQueries({ queryKey: ['accounts', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['accounts', 'stats'] })
      toast.success('Hareket eklendi')
      reset({ type: 'tahsilat', amount: 1000, note: '' })
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Elle düzeltme"
      description="Kasa hesabına bağlı olmayan elle düzeltme kaydı. Normal tahsilat için 'Tahsilat al'ı kullanın."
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
              <Label htmlFor="txn-type">Tür</Label>
              <Select
                id="txn-type"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              >
                {TRANSACTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TRANSACTION_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </div>
          )}
        />
        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="txn-amount"
              label={`Tutar (${currency})`}
              type="number"
              min={0}
              step="0.01"
              error={errors.amount?.message}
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
              id="txn-note"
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
