import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  CustomerPicker,
  type PickedCustomer,
} from '@/components/customers/CustomerPicker'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { autoAllocate } from '@/lib/allocation'
import { PAYMENT_METHOD_LABELS } from '@/lib/invoice'
import { formatKurus, kurusToTl, tlToKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { accountsService } from '@/services/accounts.service'
import { cashAccountsService } from '@/services/cash-accounts.service'
import { paymentsService } from '@/services/payments.service'
import type { CashAccountKind } from '@/types/cash.types'
import type { PaymentDirection, PaymentMethod } from '@/types/payment.types'

const LAST_ACCOUNT_KEY = 'imalathanem.lastCashAccount'
const METHOD_BY_KIND: Record<CashAccountKind, PaymentMethod> = {
  kasa: 'nakit',
  banka: 'havale',
  pos: 'kart',
}

function readLastAccount(): string | null {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY)
  } catch {
    return null
  }
}

function writeLastAccount(id: string) {
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, id)
  } catch {
    // gizli pencere vb.: hatirlamamak sorun degil
  }
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'

interface PaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  direction: PaymentDirection
  customer?: PickedCustomer
  /** Verilirse yalniz bu fatura listelenir, tutar kalani kadar gelir. */
  invoiceId?: string
}

export function PaymentDialog(props: PaymentDialogProps) {
  const title = props.direction === 'tahsilat' ? 'Tahsilat al' : 'Ödeme yap'
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} title={title}>
      {/* Kapaninca form sifirlansin diye yalniz acikken cizilir. */}
      {props.open ? <PaymentForm {...props} /> : null}
    </Dialog>
  )
}

function PaymentForm({
  onOpenChange,
  direction,
  customer: fixedCustomer,
  invoiceId,
}: PaymentDialogProps) {
  const queryClient = useQueryClient()
  const [picked, setPicked] = useState<PickedCustomer | null>(null)
  const customer = fixedCustomer ?? picked
  // null: kullanici secmedi, varsayilan turetilir.
  const [accountChoice, setAccountChoice] = useState<string | null>(null)
  const [methodChoice, setMethodChoice] = useState<PaymentMethod | null>(null)
  const [amountInput, setAmountInput] = useState<string | null>(null)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  // Kullanici dagitima dokunursa elle girilen degerler gider.
  const [manual, setManual] = useState<Record<string, string> | null>(null)

  const accountsQuery = useQuery({
    queryKey: ['cash-accounts', 'list', false],
    queryFn: () => cashAccountsService.list(),
  })
  const partyQuery = useQuery({
    queryKey: ['accounts', 'detail', customer?.id],
    queryFn: () => accountsService.getById(customer!.id),
    enabled: Boolean(customer?.id),
  })
  const openQuery = useQuery({
    queryKey: ['payments', 'open-invoices', customer?.id, direction],
    queryFn: () => paymentsService.openInvoices(customer!.id, direction),
    enabled: Boolean(customer?.id),
  })

  const currency = partyQuery.data?.currency
  const accounts = useMemo(
    () =>
      (accountsQuery.data ?? []).filter(
        (account) =>
          !account.archived && (!currency || account.currency === currency),
      ),
    [accountsQuery.data, currency],
  )
  const openInvoices = useMemo(
    () =>
      (openQuery.data ?? []).filter(
        (invoice) => !invoiceId || invoice.id === invoiceId,
      ),
    [openQuery.data, invoiceId],
  )

  // Varsayilan hesap: son kullanilan, yoksa ilk aktif hesap.
  const account =
    accounts.find((item) => item.id === accountChoice) ??
    accounts.find((item) => item.id === readLastAccount()) ??
    accounts[0]
  const accountId = account?.id ?? ''
  const method =
    methodChoice ?? (account ? METHOD_BY_KIND[account.kind] : 'nakit')

  // Tek fatura icin acildiysa tutar kalani kadar gelir.
  const target = invoiceId ? openInvoices[0] : undefined
  const amountTl =
    amountInput ?? (target ? String(kurusToTl(target.remaining)) : '')

  const amount = tlToKurus(Number(amountTl) || 0)
  const allocations = useMemo(() => {
    if (manual) {
      return openInvoices.map((invoice) => ({
        invoiceId: invoice.id,
        amount: tlToKurus(Number(manual[invoice.id]) || 0),
      }))
    }
    const auto = autoAllocate(amount, openInvoices)
    return openInvoices.map((invoice) => ({
      invoiceId: invoice.id,
      amount: auto.find((item) => item.invoiceId === invoice.id)?.amount ?? 0,
    }))
  }, [manual, amount, openInvoices])

  const allocated = allocations.reduce((sum, item) => sum + item.amount, 0)
  const overAllocated = allocated > amount
  const overInvoice = allocations.some(
    (item) =>
      item.amount >
      (openInvoices.find((invoice) => invoice.id === item.invoiceId)
        ?.remaining ?? 0),
  )
  const unallocated = amount - allocated

  const setLineAmount = (id: string, value: string) => {
    const base =
      manual ??
      Object.fromEntries(
        allocations.map((item) => [
          item.invoiceId,
          item.amount ? String(kurusToTl(item.amount)) : '',
        ]),
      )
    setManual({ ...base, [id]: value })
  }

  const mutation = useMutation({
    mutationFn: () =>
      paymentsService.create({
        direction,
        customerId: customer!.id,
        accountId,
        method,
        amount,
        date,
        // Tek fatura modunda sunucu tum faturalara dagitmasin diye acik gonderilir.
        allocations:
          manual || invoiceId
            ? allocations.filter((item) => item.amount > 0)
            : null,
        note: note.trim() || null,
      }),
    onSuccess: () => {
      writeLastAccount(accountId)
      for (const key of ['payments', 'invoices', 'accounts', 'cash-accounts']) {
        void queryClient.invalidateQueries({ queryKey: [key] })
      }
      toast.success(
        direction === 'tahsilat' ? 'Tahsilat kaydedildi' : 'Ödeme kaydedildi',
      )
      onOpenChange(false)
    },
  })

  const canSubmit =
    Boolean(customer && accountId) &&
    amount > 0 &&
    !overAllocated &&
    !overInvoice &&
    !mutation.isPending
  const shownCurrency = currency ?? 'TRY'

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit) mutation.mutate()
      }}
    >
      {fixedCustomer ? (
        <p className="text-sm">
          Cari: <span className="font-medium">{fixedCustomer.name}</span>
        </p>
      ) : (
        <CustomerPicker
          id="payment-customer"
          label="Cari"
          value={picked}
          onChange={(next) => {
            setPicked(next)
            setManual(null)
          }}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="payment-account">Hesap</Label>
          <Select
            id="payment-account"
            value={accountId}
            onChange={(event) => {
              setAccountChoice(event.target.value)
              setMethodChoice(null)
            }}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="payment-method">Yöntem</Label>
          <Select
            id="payment-method"
            value={method}
            onChange={(event) =>
              setMethodChoice(event.target.value as PaymentMethod)
            }
          >
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
              (value) => (
                <option key={value} value={value}>
                  {PAYMENT_METHOD_LABELS[value]}
                </option>
              ),
            )}
          </Select>
        </div>
        <FormField
          id="payment-amount"
          label={`Tutar (${shownCurrency})`}
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={amountTl}
          onChange={(event) => setAmountInput(event.target.value)}
        />
        <FormField
          id="payment-date"
          label="Tarih"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <FormField
        id="payment-note"
        label="Not (opsiyonel)"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />

      {customer && openInvoices.length > 0 ? (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Faturalara dağıtım</h3>
          <ul className="space-y-2">
            {openInvoices.map((invoice) => {
              const line = allocations.find(
                (item) => item.invoiceId === invoice.id,
              )
              return (
                <li
                  key={invoice.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-2 text-sm"
                  data-testid={`alloc-${invoice.id}`}
                >
                  <div>
                    <p className="mono">{invoice.number ?? 'Taslak'}</p>
                    <p className="text-xs text-muted-foreground">
                      Vade{' '}
                      <span
                        className={cn(invoice.overdue && 'text-destructive')}
                      >
                        {formatDate(invoice.dueDate)}
                      </span>{' '}
                      · Kalan {formatKurus(invoice.remaining, shownCurrency)}
                    </p>
                  </div>
                  <label className="relative">
                    <span className="sr-only">
                      {invoice.number ?? 'Fatura'} için dağıtılan
                    </span>
                    <Input
                      className="w-32 text-right"
                      type="number"
                      min={0}
                      step="0.01"
                      value={
                        manual
                          ? (manual[invoice.id] ?? '')
                          : line?.amount
                            ? String(kurusToTl(line.amount))
                            : ''
                      }
                      onChange={(event) =>
                        setLineAmount(invoice.id, event.target.value)
                      }
                    />
                  </label>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {overAllocated ? (
        <p className="text-sm text-destructive">
          Dağıtılan toplam tutardan fazla olamaz.
        </p>
      ) : null}
      {overInvoice ? (
        <p className="text-sm text-destructive">
          Bir faturaya kalanından fazla dağıtılamaz.
        </p>
      ) : null}
      {!overAllocated && unallocated > 0 && customer ? (
        <p className="text-sm text-muted-foreground">
          {formatKurus(unallocated, shownCurrency)} avans olarak cari bakiyede
          kalır.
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
          {mutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
        </Button>
      </div>
    </form>
  )
}
