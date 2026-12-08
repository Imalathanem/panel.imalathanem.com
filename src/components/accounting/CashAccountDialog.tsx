import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { CURRENCY_LABELS } from '@/lib/accounts'
import { CASH_ACCOUNT_KIND_LABELS } from '@/lib/invoice'
import { tlToKurus } from '@/lib/money'
import { cashAccountsService } from '@/services/cash-accounts.service'
import { CURRENCIES, type Currency } from '@/types/account.types'
import type { CashAccount, CashAccountKind } from '@/types/cash.types'

interface CashAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Verilirse duzenleme: tur, para birimi ve acilis bakiyesi kilitli. */
  account?: CashAccount
}

export function CashAccountDialog(props: CashAccountDialogProps) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.account ? 'Hesabı düzenle' : 'Yeni hesap'}
    >
      {props.open ? <CashAccountForm {...props} /> : null}
    </Dialog>
  )
}

function CashAccountForm({ onOpenChange, account }: CashAccountDialogProps) {
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<CashAccountKind>(account?.kind ?? 'kasa')
  const [name, setName] = useState(account?.name ?? '')
  const [currency, setCurrency] = useState<Currency>(account?.currency ?? 'TRY')
  const [iban, setIban] = useState(account?.iban ?? '')
  const [opening, setOpening] = useState('')

  const mutation = useMutation({
    mutationFn: () => {
      const ibanValue = kind === 'banka' ? iban.trim() || null : null
      if (account) {
        return cashAccountsService.update(account.id, {
          name: name.trim(),
          iban: ibanValue,
        })
      }
      return cashAccountsService.create({
        kind,
        name: name.trim(),
        currency,
        iban: ibanValue,
        openingBalance: tlToKurus(Number(opening) || 0),
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cash-accounts'] })
      toast.success(account ? 'Hesap güncellendi' : 'Hesap eklendi')
      onOpenChange(false)
    },
  })

  const nameOk = name.trim().length >= 2

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (nameOk) mutation.mutate()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="cash-kind">Tür</Label>
          <Select
            id="cash-kind"
            value={kind}
            disabled={Boolean(account)}
            onChange={(event) => setKind(event.target.value as CashAccountKind)}
          >
            {(Object.keys(CASH_ACCOUNT_KIND_LABELS) as CashAccountKind[]).map(
              (value) => (
                <option key={value} value={value}>
                  {CASH_ACCOUNT_KIND_LABELS[value]}
                </option>
              ),
            )}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="cash-currency">Para birimi</Label>
          <Select
            id="cash-currency"
            value={currency}
            disabled={Boolean(account)}
            onChange={(event) => setCurrency(event.target.value as Currency)}
          >
            {CURRENCIES.map((value) => (
              <option key={value} value={value}>
                {CURRENCY_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <FormField
        id="cash-name"
        label="Ad"
        placeholder="Ör. Ziraat vadesiz"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {kind === 'banka' ? (
        <FormField
          id="cash-iban"
          label="IBAN (opsiyonel)"
          value={iban}
          onChange={(event) => setIban(event.target.value)}
        />
      ) : null}
      {account ? null : (
        <FormField
          id="cash-opening"
          label={`Açılış bakiyesi (${currency})`}
          type="number"
          step="0.01"
          inputMode="decimal"
          value={opening}
          onChange={(event) => setOpening(event.target.value)}
        />
      )}
      <FormError error={mutation.error} />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Vazgeç
        </Button>
        <Button type="submit" disabled={!nameOk || mutation.isPending}>
          {mutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
        </Button>
      </div>
    </form>
  )
}
