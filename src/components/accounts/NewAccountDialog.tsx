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
import { ACCOUNT_TYPE_LABELS } from '@/lib/accounts'
import {
  createAccountSchema,
  type CreateAccountFormValues,
} from '@/schemas/account.schema'
import { accountsService } from '@/services/accounts.service'
import type { AccountParty } from '@/types/account.types'
import { ACCOUNT_TYPES } from '@/types/account.types'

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
      phone: '',
      city: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: accountsService.create,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['accounts', 'list'] })
      const previousLists = queryClient.getQueriesData<AccountParty[]>({
        queryKey: ['accounts', 'list'],
      })
      const tempId = `temp-${crypto.randomUUID().slice(0, 8)}`
      const optimistic: AccountParty = {
        id: tempId,
        code: 'CR-••••',
        name: payload.name,
        type: payload.type,
        phone: payload.phone,
        city: payload.city,
        balance: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        note: payload.note ?? null,
        transactions: [],
      }
      for (const [key, list] of previousLists) {
        if (!list) continue
        queryClient.setQueryData<AccountParty[]>(key, [optimistic, ...list])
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
      const listQueries = queryClient.getQueriesData<AccountParty[]>({
        queryKey: ['accounts', 'list'],
      })
      for (const [key, list] of listQueries) {
        if (!list) continue
        queryClient.setQueryData<AccountParty[]>(
          key,
          list.map((item) => (item.id === context?.tempId ? created : item)),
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
          createMutation.mutate({ ...values, note: values.note || null }),
        )}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="acc-name"
              label="Unvan"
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
          name="phone"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="acc-phone"
              label="Telefon"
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
              id="acc-city"
              label="Şehir"
              error={errors.city?.message}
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
