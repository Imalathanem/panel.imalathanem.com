import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useOnClickOutside } from '@/hooks/useOnClickOutside'
import { cn } from '@/lib/utils'
import {
  createAccountSchema,
  type CreateAccountFormValues,
} from '@/schemas/account.schema'
import { accountsService } from '@/services/accounts.service'
import type { AccountParty } from '@/types/account.types'

export interface PickedCustomer {
  id: string
  name: string
}

interface CustomerPickerProps {
  id?: string
  label?: string
  value: PickedCustomer | null
  onChange: (customer: PickedCustomer | null) => void
  error?: string
}

/**
 * Cari kartlarından müşteri seçer. Kayıt yoksa açılır listenin içinden
 * yeni müşteri oluşturulur — böylece iş emri diyaloğundan çıkmak gerekmez.
 */
export function CustomerPicker({
  id = 'customer-picker',
  label = 'Müşteri',
  value,
  onChange,
  error,
}: CustomerPickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedSearch = useDebouncedValue(search, 250)

  const close = useCallback(() => {
    setOpen(false)
    setCreating(false)
  }, [])

  useOnClickOutside(containerRef, close, open)

  const listQuery = useQuery({
    queryKey: ['accounts', 'picker', debouncedSearch],
    queryFn: async () => {
      const page = await accountsService.list({
        search: debouncedSearch || undefined,
        type: 'musteri',
        sort: 'ad',
        limit: 8,
      })
      return page.items
    },
    enabled: open && !creating,
  })

  const select = (customer: AccountParty) => {
    onChange({ id: customer.id, name: customer.name })
    setSearch('')
    close()
  }

  return (
    <div className="flex flex-col gap-2" ref={containerRef}>
      <Label htmlFor={id}>{label}</Label>

      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-input px-3 py-1.5">
          <span className="truncate text-sm font-medium">{value.name}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Müşteri seçimini temizle"
            onClick={() => {
              onChange(null)
              setOpen(true)
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={id}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder="Müşteri ara veya yeni ekle…"
            className="pl-9"
            autoComplete="off"
            aria-expanded={open}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      )}

      {open && !value ? (
        <div className="rounded-md border border-border bg-card p-1 shadow-sm">
          {creating ? (
            <InlineCustomerForm
              initialName={search}
              onCancel={() => setCreating(false)}
              onCreated={select}
            />
          ) : (
            <CustomerOptions
              query={listQuery}
              search={search}
              onSelect={select}
              onCreate={() => setCreating(true)}
            />
          )}
        </div>
      ) : null}

      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function CustomerOptions({
  query,
  search,
  onSelect,
  onCreate,
}: {
  query: ReturnType<typeof useQuery<AccountParty[]>>
  search: string
  onSelect: (customer: AccountParty) => void
  onCreate: () => void
}) {
  if (query.isPending) {
    return (
      <div className="space-y-1 p-1">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  }

  const customers = query.data ?? []

  return (
    <ul className="max-h-56 overflow-y-auto">
      {customers.map((customer) => (
        <li key={customer.id}>
          <button
            type="button"
            onClick={() => onSelect(customer)}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm',
              'hover:bg-accent/60',
            )}
          >
            <span className="truncate">{customer.name}</span>
            <span className="mono shrink-0 text-xs text-muted-foreground">
              {customer.code}
            </span>
          </button>
        </li>
      ))}

      {customers.length === 0 ? (
        <li className="px-2 py-2 text-sm text-muted-foreground">
          Eşleşen müşteri yok.
        </li>
      ) : null}

      <li className="mt-1 border-t border-border pt-1">
        <button
          type="button"
          onClick={onCreate}
          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-medium text-brand-dark hover:bg-accent/60"
        >
          <Plus className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {search.trim() ? `“${search.trim()}” adıyla yeni müşteri` : 'Yeni müşteri'}
          </span>
        </button>
      </li>
    </ul>
  )
}

function InlineCustomerForm({
  initialName,
  onCancel,
  onCreated,
}: {
  initialName: string
  onCancel: () => void
  onCreated: (customer: AccountParty) => void
}) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      name: initialName.trim(),
      type: 'musteri',
      phone: '',
      city: '',
      note: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: accountsService.create,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      onCreated(created)
    },
  })

  return (
    <div className="space-y-3 p-2">
      <p className="text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">
        Yeni müşteri
      </p>

      <Controller
        name="name"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="picker-name"
            label="Unvan"
            error={errors.name?.message}
          />
        )}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="picker-phone"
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
              id="picker-city"
              label="Şehir"
              error={errors.city?.message}
            />
          )}
        />
      </div>

      <FormError error={createMutation.error} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Vazgeç
        </Button>
        {/* İş emri formunun içindeyiz: submit yerine tıklama ile kaydet. */}
        <Button
          type="button"
          size="sm"
          disabled={createMutation.isPending}
          onClick={handleSubmit((values) =>
            createMutation.mutate({
              ...values,
              type: 'musteri',
              note: values.note || null,
            }),
          )}
        >
          <Check className="mr-1 size-4" aria-hidden="true" />
          {createMutation.isPending ? 'Kaydediliyor...' : 'Kaydet ve seç'}
        </Button>
      </div>
    </div>
  )
}
