import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  newTempId,
  prependOptimistic,
  replaceOptimistic,
  rollbackOptimistic,
} from '@/lib/optimistic'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { ACCOUNT_TYPE_LABELS, CURRENCY_LABELS } from '@/lib/accounts'
import {
  createAccountSchema,
  type CreateAccountFormValues,
  termDaysOf,
} from '@/schemas/account.schema'
import { accountsService } from '@/services/accounts.service'
import type { AccountParty } from '@/types/account.types'
import { ACCOUNT_TYPES, CURRENCIES } from '@/types/account.types'

interface NewAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewAccountDialog({
  open,
  onOpenChange,
}: NewAccountDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      name: '',
      type: 'musteri',
      currency: 'TRY',
      phone: '',
      city: '',
      address: '',
      taxNumber: '',
      taxOffice: '',
      district: '',
      email: '',
      paymentTermDays: null,
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: accountsService.create,
    onMutate: async (payload) => {
      const tempId = newTempId()
      const optimistic: AccountParty = {
        id: tempId,
        code: 'CR-••••',
        name: payload.name,
        type: payload.type,
        currency: payload.currency ?? 'TRY',
        phone: payload.phone ?? '',
        city: payload.city ?? '',
        address: payload.address ?? '',
        taxNumber: payload.taxNumber ?? '',
        taxOffice: payload.taxOffice ?? '',
        district: payload.district ?? '',
        email: payload.email ?? '',
        paymentTermDays: payload.paymentTermDays ?? null,
        balance: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        note: payload.note ?? null,
        transactions: [],
      }
      return prependOptimistic<AccountParty>(
        queryClient,
        ['accounts', 'list'],
        optimistic,
      )
    },
    onError: (_error, _payload, context) => {
      rollbackOptimistic(queryClient, context)
    },
    onSuccess: (created, _p, context) => {
      if (context) {
        replaceOptimistic<AccountParty>(
          queryClient,
          ['accounts', 'list'],
          context.tempId,
          created,
        )
      }
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Cari oluşturuldu')
      reset()
      onOpenChange(false)
      navigate(`/cari/${created.id}`)
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Yeni cari"
      description="Müşteri veya tedarikçi kaydı oluşturun."
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          createMutation.mutate({
            ...values,
            paymentTermDays: termDaysOf(values.paymentTermDays),
            note: values.note || null,
          }),
        )}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="acc-name"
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
              <Label htmlFor="acc-type">Tip</Label>
              <Select
                id="acc-type"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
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
              <Label htmlFor="acc-currency">Para birimi</Label>
              <Select
                id="acc-currency"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {CURRENCY_LABELS[currency]}
                  </option>
                ))}
              </Select>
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
                id="acc-phone"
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
                id="acc-city"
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
              id="acc-address"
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
              id="acc-tax-number"
              label="VKN / TC kimlik no (opsiyonel)"
              inputMode="numeric"
              error={errors.taxNumber?.message}
            />
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="taxOffice"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="acc-tax-office"
                label="Vergi dairesi (opsiyonel)"
                error={errors.taxOffice?.message}
              />
            )}
          />
          <Controller
            name="district"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="acc-district"
                label="İlçe (opsiyonel)"
                error={errors.district?.message}
              />
            )}
          />
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="acc-email"
                type="email"
                label="E-posta (opsiyonel)"
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            name="paymentTermDays"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                value={field.value ?? ''}
                id="acc-payment-term"
                type="number"
                min={0}
                max={365}
                label="Varsayılan vade (gün)"
                error={errors.paymentTermDays?.message}
              />
            )}
          />
        </div>
        <FormError error={createMutation.error} />
        <div className="flex justify-end gap-2">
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
