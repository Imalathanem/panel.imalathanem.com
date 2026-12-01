import { InvoiceTotals } from '@/components/accounting/InvoiceTotals'
import { INVOICE_TYPE_LABELS, INVOICE_UNIT_LABELS } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import type { OrganizationBilling } from '@/types/auth.types'
import type { Invoice } from '@/types/invoice.types'

const numberTr = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 6 })

function formatDocDate(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

/**
 * Faturanin kagit gorunumu; detay sayfasi ve yazdirma ayni bileseni kullanir.
 * Tema ne olursa olsun beyaz kagit olarak cizilir.
 */
export function InvoiceDocument({
  invoice,
  seller,
}: {
  invoice: Invoice
  seller: OrganizationBilling | null
}) {
  const showDiscount = invoice.lines.some((line) => line.discountRate > 0)
  const showWithholding = invoice.lines.some((line) => line.withholdingCode)
  const party = invoice.party

  return (
    <article className="mx-auto w-full max-w-[210mm] bg-white px-[10mm] py-[10mm] text-[13px] leading-relaxed text-neutral-900 shadow-sm print:max-w-none print:px-0 print:py-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
        <div className="max-w-[60%]">
          <p className="text-lg font-bold">{seller?.legalName ?? '—'}</p>
          {seller ? (
            <>
              <p>
                {[seller.address, seller.district, seller.city]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p>
                VD: {seller.taxOffice} · VKN: {seller.taxNumber}
              </p>
            </>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tracking-[0.2em]">FATURA</p>
          {invoice.type !== 'SATIS' ? (
            <p className="text-xs font-semibold">
              {INVOICE_TYPE_LABELS[invoice.type]}
            </p>
          ) : null}
          <dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 text-xs">
            <dt className="text-neutral-500">No</dt>
            <dd className="font-mono">{invoice.number ?? 'TASLAK'}</dd>
            <dt className="text-neutral-500">Tarih</dt>
            <dd className="font-mono">{formatDocDate(invoice.issueDate)}</dd>
            {invoice.dueDate ? (
              <>
                <dt className="text-neutral-500">Vade</dt>
                <dd className="font-mono">{formatDocDate(invoice.dueDate)}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </header>

      <section className="mt-5">
        <p className="text-[11px] font-bold tracking-widest text-neutral-500 uppercase">
          {invoice.direction === 'alis' ? 'Satıcı' : 'Sayın'}
        </p>
        <p className="mt-1 font-semibold">{party.name}</p>
        {party.address || party.city ? (
          <p>
            {[party.address, party.district, party.city]
              .filter(Boolean)
              .join(', ')}
          </p>
        ) : null}
        {party.taxNumber ? (
          <p>
            {party.taxOffice ? `VD: ${party.taxOffice} · ` : ''}VKN/TCKN:{' '}
            {party.taxNumber}
          </p>
        ) : null}
      </section>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-neutral-900 text-[11px] tracking-wider text-neutral-500 uppercase">
              <th className="py-1.5 pr-2 font-semibold">#</th>
              <th className="py-1.5 pr-2 font-semibold">Açıklama</th>
              <th className="py-1.5 pr-2 text-right font-semibold">Miktar</th>
              <th className="py-1.5 pr-2 text-right font-semibold">
                Birim fiyat
              </th>
              {showDiscount ? (
                <th className="py-1.5 pr-2 text-right font-semibold">İsk. %</th>
              ) : null}
              <th className="py-1.5 pr-2 text-right font-semibold">KDV %</th>
              {showWithholding ? (
                <th className="py-1.5 pr-2 font-semibold">Tevkifat</th>
              ) : null}
              <th className="py-1.5 text-right font-semibold">Tutar</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              <tr
                key={line.id}
                className="border-b border-neutral-200 align-top"
              >
                <td className="py-1.5 pr-2 font-mono text-neutral-500">
                  {index + 1}
                </td>
                <td className="py-1.5 pr-2">{line.description}</td>
                <td className="py-1.5 pr-2 text-right font-mono whitespace-nowrap">
                  {numberTr.format(line.quantity)}{' '}
                  {INVOICE_UNIT_LABELS[line.unit]}
                </td>
                <td className="py-1.5 pr-2 text-right font-mono whitespace-nowrap">
                  {formatKurus(line.unitPrice, invoice.currency)}
                </td>
                {showDiscount ? (
                  <td className="py-1.5 pr-2 text-right font-mono">
                    {line.discountRate > 0 ? line.discountRate : ''}
                  </td>
                ) : null}
                <td className="py-1.5 pr-2 text-right font-mono">
                  {line.vatRate}
                </td>
                {showWithholding ? (
                  <td className="py-1.5 pr-2 font-mono">
                    {line.withholdingCode
                      ? `${line.withholdingCode} ${line.withholdingRate}/10`
                      : ''}
                  </td>
                ) : null}
                <td className="py-1.5 text-right font-mono whitespace-nowrap">
                  {formatKurus(line.amounts.net, invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <InvoiceTotals totals={invoice.totals} currency={invoice.currency} />
      </div>

      {invoice.note ? (
        <p className="mt-6 whitespace-pre-line">{invoice.note}</p>
      ) : null}
      {seller?.iban && invoice.direction === 'satis' ? (
        <p className="mt-4 text-xs">
          IBAN: <span className="font-mono">{seller.iban}</span>
        </p>
      ) : null}
      {invoice.documentKind === 'ic' ? (
        <p className="mt-8 text-[10px] text-neutral-500">
          Bu belge İmalathanem&apos;de oluşturulmuş iç kayıttır; e-Fatura
          değildir.
        </p>
      ) : null}
    </article>
  )
}
