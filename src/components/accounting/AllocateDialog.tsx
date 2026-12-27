import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { autoAllocate } from '@/lib/allocation'
import { formatKurus, kurusToTl, tlToKurus } from '@/lib/money'
import { paymentsService } from '@/services/payments.service'
import type { Payment } from '@/types/payment.types'

/** Avans kalan tahsilati/odemeyi acik faturalara baglar. */
export function AllocateDialog({
  payment,
  onOpenChange,
}: {
  payment: Payment | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog
      open={payment !== null}
      onOpenChange={onOpenChange}
      title="Faturaya bağla"
    >
      {payment ? (
        <AllocateForm payment={payment} onOpenChange={onOpenChange} />
      ) : null}
    </Dialog>
  )
}

function AllocateForm({
  payment,
  onOpenChange,
}: {
  payment: Payment
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [edited, setEdited] = useState<Record<string, string> | null>(null)
  const openQuery = useQuery({
    queryKey: [
      'payments',
      'open-invoices',
      payment.customerId,
      payment.direction,
    ],
    queryFn: () =>
      paymentsService.openInvoices(payment.customerId, payment.direction),
  })
  const open = useMemo(() => openQuery.data ?? [], [openQuery.data])

  const values = useMemo(() => {
    if (edited) return edited
    const auto = autoAllocate(payment.unallocated, open)
    return Object.fromEntries(
      auto.map((item) => [item.invoiceId, String(kurusToTl(item.amount))]),
    )
  }, [edited, open, payment.unallocated])

  const allocations = open
    .map((invoice) => ({
      invoiceId: invoice.id,
      amount: tlToKurus(Number(values[invoice.id]) || 0),
    }))
    .filter((item) => item.amount > 0)
  const total = allocations.reduce((sum, item) => sum + item.amount, 0)
  const tooMuch = total > payment.unallocated

  const mutation = useMutation({
    mutationFn: () => paymentsService.allocate(payment.id, allocations),
    onSuccess: () => {
      for (const key of ['payments', 'invoices', 'accounts']) {
        void queryClient.invalidateQueries({ queryKey: [key] })
      }
      toast.success('Faturaya bağlandı')
      onOpenChange(false)
    },
  })

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!tooMuch && total > 0) mutation.mutate()
      }}
    >
      <p className="text-sm text-muted-foreground">
        Boşta: {formatKurus(payment.unallocated, payment.currency)}
      </p>
      {open.length === 0 && openQuery.isSuccess ? (
        <p className="text-sm">Bu carinin açık faturası yok.</p>
      ) : null}
      <ul className="space-y-2">
        {open.map((invoice) => (
          <li
            key={invoice.id}
            className="grid grid-cols-[1fr_auto] items-center gap-2 text-sm"
          >
            <span>
              <span className="mono">{invoice.number}</span> · Kalan{' '}
              {formatKurus(invoice.remaining, payment.currency)}
            </span>
            <label className="relative">
              <span className="sr-only">
                {invoice.number ?? 'Fatura'} için dağıtılan
              </span>
              <Input
                className="w-32 text-right"
                type="number"
                min={0}
                step="0.01"
                value={values[invoice.id] ?? ''}
                onChange={(event) =>
                  setEdited({ ...values, [invoice.id]: event.target.value })
                }
              />
            </label>
          </li>
        ))}
      </ul>
      {tooMuch ? (
        <p className="text-sm text-destructive">
          Toplam boşta kalan tutarı aşamaz.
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
        <Button
          type="submit"
          disabled={tooMuch || total === 0 || mutation.isPending}
        >
          Bağla
        </Button>
      </div>
    </form>
  )
}
