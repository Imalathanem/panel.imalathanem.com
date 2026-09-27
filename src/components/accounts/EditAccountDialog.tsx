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
import { ACCOUNT_TYPE_LABELS, CURRENCY_LABELS } from '@/lib/accounts'
import {
  updateAccountSchema,
  type UpdateAccountFormValues,
} from '@/schemas/account.schema'
import { accountsService } from '@/services/accounts.service'
import type { AccountParty } from '@/types/account.types'
import { ACCOUNT_TYPES, CURRENCIES } from '@/types/account.types'

interface EditAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: AccountParty
}

export function EditAccountDialog({
  open,
  onOpenChange,
  account,
}: EditAccountDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateAccountFormValues>({
    resolver: zodResolver(updateAccountSchema),
    defaultValues: {
      name: account.name,
      type: account.type,
      currency: account.currency,
      phone: account.phone,
      city: account.city,
      address: account.address,
      taxNumber: account.taxNumber,
      note: account.note ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: UpdateAccountFormValues) =>
      accountsService.update(account.id, { ...values, note: values.note || null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['accounts', 'detail', account.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Cari güncellendi')
      onOpenChange(false)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cariyi düzenle"
      description={account.code}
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
              id="edit-acc-name"
              label="Ad soyad / unvan"
              error={errors.name?.message}
            />
          )}
        />
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-acc-type">Tip</Label>
              <Select
                id="edit-acc-type"
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
              >
                {ACCOUNT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {ACCOUNT_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </div>
          )}
        />
        <Controller
          name="currency"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-acc-currency">Para birimi</Label>
              <Select
                id="edit-acc-currency"
                value={field.value}
                disabled={account.balance !== 0}
                onChange={(event) => field.onChange(event.target.value)}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {CURRENCY_LABELS[currency]}
                  </option>
                ))}
              </Select>
              {account.balance !== 0 ? (
                <p className="text-xs text-muted-foreground">
                  Bakiye sıfır değilken para birimi değiştirilemez.
                </p>
              ) : null}
            </div>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="edit-acc-phone"
                label="Telefon (opsiyonel)"
                error={errors.phone?.message}
              />
            )}
          />
          <Controller
            name="city"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="edit-acc-city"
                label="Şehir (opsiyonel)"
                error={errors.city?.message}
              />
            )}
          />
        </div>
        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="edit-acc-address"
              label="Adres (opsiyonel)"
              error={errors.address?.message}
            />
          )}
        />
        <Controller
          name="taxNumber"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="edit-acc-tax-number"
              label="VKN / TC kimlik no (opsiyonel)"
              inputMode="numeric"
              error={errors.taxNumber?.message}
            />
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
