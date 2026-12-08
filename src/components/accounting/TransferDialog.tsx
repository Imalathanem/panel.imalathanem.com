import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { tlToKurus } from '@/lib/money'
import { cashAccountsService } from '@/services/cash-accounts.service'
import type { CashAccount } from '@/types/cash.types'

interface TransferDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: CashAccount[]
}

/** Iki hesap arasi para aktarimi (virman); yalniz ayni para birimi. */
export function TransferDialog(props: TransferDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} title="Virman">
      {props.open ? <TransferForm {...props} /> : null}
    </Dialog>
  )
}

function TransferForm({ onOpenChange, accounts }: TransferDialogProps) {
  const queryClient = useQueryClient()
  const active = accounts.filter((account) => !account.archived)
  const [fromId, setFromId] = useState(active[0]?.id ?? '')
  const [toChoice, setToChoice] = useState('')
  const [amountTl, setAmountTl] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')

  const from = active.find((account) => account.id === fromId)
  const targets = active.filter(
    (account) => account.id !== fromId && account.currency === from?.currency,
  )
  const toId = targets.some((account) => account.id === toChoice)
    ? toChoice
    : (targets[0]?.id ?? '')
  const amount = tlToKurus(Number(amountTl) || 0)

  const mutation = useMutation({
    mutationFn: () =>
      cashAccountsService.transfer({
        fromAccountId: fromId,
        toAccountId: toId,
        amount,
        date,
        note: note.trim() || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cash-accounts'] })
      toast.success('Virman kaydedildi')
      onOpenChange(false)
    },
  })

  const canSubmit = Boolean(fromId && toId) && amount > 0 && !mutation.isPending

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit) mutation.mutate()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-from">Çıkış hesabı</Label>
          <Select
            id="transfer-from"
            value={fromId}
            onChange={(event) => setFromId(event.target.value)}
          >
            {active.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} ({account.currency})
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-to">Giriş hesabı</Label>
          <Select
            id="transfer-to"
            value={toId}
            onChange={(event) => setToChoice(event.target.value)}
          >
            {targets.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} ({account.currency})
              </option>
            ))}
          </Select>
        </div>
        <FormField
          id="transfer-amount"
          label={`Tutar (${from?.currency ?? 'TRY'})`}
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={amountTl}
          onChange={(event) => setAmountTl(event.target.value)}
        />
        <FormField
          id="transfer-date"
          label="Tarih"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <FormField
        id="transfer-note"
        label="Not (opsiyonel)"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {from && targets.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aynı para biriminde başka hesap yok.
        </p>
      ) : null}
      <FormError error={mutation.error} />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Vazgeç
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          Kaydet
        </Button>
      </div>
    </form>
  )
}
