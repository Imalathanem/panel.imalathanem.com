import { formatKurus } from '@/lib/money'
import type { Currency } from '@/types/account.types'
import type { InvoiceTotals as Totals } from '@/types/invoice.types'

export function InvoiceTotals({
  totals,
  currency,
}: {
  totals: Totals
  currency: Currency
}) {
  const row = (label: string, value: number, strong = false) => (
    <div
      className={`flex justify-between gap-6 ${strong ? 'border-t border-border pt-2 text-base font-semibold' : ''}`}
    >
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className="mono">{formatKurus(value, currency)}</dd>
    </div>
  )

  return (
    <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
      {row('Ara toplam', totals.lineExtension)}
      {totals.discount > 0 ? row('İskonto', -totals.discount) : null}
      {row('Matrah', totals.taxBase)}
      {totals.vatByRate.map((group) => (
        <div key={group.rate}>{row(`KDV %${group.rate}`, group.vat)}</div>
      ))}
      {totals.withholding > 0 ? row('Tevkifat', -totals.withholding) : null}
      {row('Ödenecek', totals.payable, true)}
    </dl>
  )
}
