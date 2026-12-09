import { canViewAccounts } from '@/lib/permissions'
import { useQuery } from '@tanstack/react-query'
import { Printer } from 'lucide-react'
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { formatOlcuMeasureTr, olcuLineMeasure } from '@/lib/olcu-line'
import { formatQuoteAmountTr } from '@/lib/work-order'
import { accountsService } from '@/services/accounts.service'
import { workOrdersService } from '@/services/work-orders.service'
import type { MeasuredLine } from '@/types/work-order.types'

const numberTr = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 })

/** Belgede tarih yılıyla birlikte yazılır (01.10.2026). */
function formatDocDate(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

/** Ölçü sütunu: alan için "en × boy", uzunluk için tek değer. */
function dimensionText(line: MeasuredLine): string {
  if (line.unit === 'metrekare' && line.width && line.length) {
    return `${numberTr.format(line.width)} m × ${numberTr.format(line.length)} m`
  }
  if (line.unit === 'metre' && line.length) {
    return `${numberTr.format(line.length)} m`
  }
  return ''
}

function measureText(line: MeasuredLine): string {
  return formatOlcuMeasureTr(
    olcuLineMeasure({
      unit: line.unit,
      width: line.width ?? '',
      length: line.length ?? '',
      quantity: line.quantity ?? '',
    }),
    line.unit,
  )
}

/**
 * Müşteriye verilecek teklif çıktısı. Panel kabuğu olmadan açılır; tarayıcının
 * yazdır penceresinden kâğıda ya da "PDF olarak kaydet" ile dosyaya alınır.
 * Tema ne olursa olsun beyaz kâğıt görünümünde çizilir.
 */
export function QuotePrintPage() {
  const { id = '', quoteId = '' } = useParams()
  const { profile } = useAuth()

  const orderQuery = useQuery({
    queryKey: ['work-orders', 'detail', id],
    queryFn: () => workOrdersService.getById(id),
    enabled: Boolean(id),
  })

  const customerId = orderQuery.data?.customerId ?? null
  const customerQuery = useQuery({
    queryKey: ['accounts', 'detail', customerId],
    queryFn: () => accountsService.getById(customerId!),
    enabled:
      Boolean(customerId) &&
      (profile?.user.role !== 'custom' || canViewAccounts(profile.user)),
  })

  const order = orderQuery.data
  const quote = order?.quotes.find((item) => item.id === quoteId)
  const documentNo = order && quote ? `${order.code}-${quote.no}` : ''

  // PDF dosya adı belge başlığından gelir.
  useEffect(() => {
    if (!documentNo) return
    const previous = document.title
    document.title = `Teklif ${documentNo}`
    return () => {
      document.title = previous
    }
  }, [documentNo])

  if (orderQuery.isPending) {
    return <p className="p-8 text-sm text-muted-foreground">Yükleniyor...</p>
  }

  if (!order || !quote) {
    return (
      <p className="p-8 text-sm text-muted-foreground">Teklif bulunamadı.</p>
    )
  }

  const customer = customerQuery.data
  const lines: MeasuredLine[] =
    quote.lines.length > 0
      ? quote.lines
      : [
          {
            productId: null,
            productName: quote.title || order.title || 'Teklif tutarı',
            unit: 'adet',
            width: null,
            length: null,
            quantity: 1,
            unitPrice: quote.subtotal,
            lineTotal: quote.subtotal,
          },
        ]

  return (
    <div className="min-h-screen bg-muted/40 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-4 print:hidden">
        <p className="text-sm text-muted-foreground">
          Kâğıda yazdırabilir ya da yazdır penceresinde “PDF olarak kaydet”i
          seçip müşteriye gönderebilirsiniz.
        </p>
        <Button type="button" onClick={() => window.print()}>
          <Printer className="mr-1.5 size-4" aria-hidden="true" />
          Yazdır / PDF
        </Button>
      </div>

      <article className="mx-auto max-w-[210mm] bg-white px-[14mm] py-[12mm] text-[13px] leading-relaxed text-neutral-900 shadow-sm print:max-w-none print:px-0 print:py-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
          <div>
            <p className="text-xl font-bold">{profile?.organization.name}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold tracking-[0.2em]">TEKLİF</p>
            <dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 text-xs">
              <dt className="text-neutral-500">No</dt>
              <dd className="font-mono">{documentNo}</dd>
              <dt className="text-neutral-500">Tarih</dt>
              <dd className="font-mono">{formatDocDate(quote.createdAt)}</dd>
              {quote.validUntil ? (
                <>
                  <dt className="text-neutral-500">Geçerlilik</dt>
                  <dd className="font-mono">
                    {formatDocDate(quote.validUntil)}
                  </dd>
                </>
              ) : null}
            </dl>
          </div>
        </header>

        <section className="mt-5 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold tracking-widest text-neutral-500 uppercase">
              Sayın
            </p>
            <p className="mt-1 font-semibold">
              {customer?.name ?? order.customerName}
            </p>
            {customer?.address || customer?.city ? (
              <p>
                {[customer.address, customer.city].filter(Boolean).join(', ')}
              </p>
            ) : null}
            {customer?.phone ? <p>Tel: {customer.phone}</p> : null}
            {customer?.taxNumber ? <p>VKN/TCKN: {customer.taxNumber}</p> : null}
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-widest text-neutral-500 uppercase">
              Konu
            </p>
            <p className="mt-1">
              {quote.title || order.title || 'Fiyat teklifi'}
            </p>
          </div>
        </section>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-neutral-900 text-[11px] tracking-wider text-neutral-500 uppercase">
                <th className="py-1.5 pr-2 font-semibold">#</th>
                <th className="py-1.5 pr-2 font-semibold">Ürün / Açıklama</th>
                <th className="py-1.5 pr-2 font-semibold">Ölçü</th>
                <th className="py-1.5 pr-2 text-right font-semibold">Miktar</th>
                <th className="py-1.5 pr-2 text-right font-semibold">
                  Birim fiyat
                </th>
                <th className="py-1.5 text-right font-semibold">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr
                  key={index}
                  className="border-b border-neutral-200 align-top"
                >
                  <td className="py-1.5 pr-2 font-mono text-neutral-500">
                    {index + 1}
                  </td>
                  <td className="py-1.5 pr-2">{line.productName}</td>
                  <td className="py-1.5 pr-2 font-mono whitespace-nowrap">
                    {dimensionText(line)}
                  </td>
                  <td className="py-1.5 pr-2 text-right font-mono whitespace-nowrap">
                    {measureText(line)}
                  </td>
                  <td className="py-1.5 pr-2 text-right font-mono whitespace-nowrap">
                    {line.unitPrice !== null
                      ? formatQuoteAmountTr(line.unitPrice)
                      : ''}
                  </td>
                  <td className="py-1.5 text-right font-mono whitespace-nowrap">
                    {line.discountAmount ? (
                      <span className="block text-[0.7rem] text-neutral-500">
                        İskonto
                        {line.discountType === 'yuzde'
                          ? ` %${line.discountValue}`
                          : ''}{' '}
                        −{formatQuoteAmountTr(line.discountAmount)}
                      </span>
                    ) : null}
                    {formatQuoteAmountTr(line.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-4 ml-auto w-full max-w-[80mm] space-y-1">
          <div className="flex justify-between gap-4">
            <dt>Ara toplam</dt>
            <dd className="font-mono">{formatQuoteAmountTr(quote.subtotal)}</dd>
          </div>
          {quote.discount > 0 ? (
            <div className="flex justify-between gap-4">
              <dt>
                İskonto
                {quote.discountType === 'yuzde'
                  ? ` (%${quote.discountValue})`
                  : ''}
              </dt>
              <dd className="font-mono">
                −{formatQuoteAmountTr(quote.discount)}
              </dd>
            </div>
          ) : null}
          {quote.vatRate > 0 ? (
            <div className="flex justify-between gap-4">
              <dt>KDV (%{quote.vatRate})</dt>
              <dd className="font-mono">
                {formatQuoteAmountTr(quote.vatAmount)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 border-t-2 border-neutral-900 pt-1.5 text-base font-bold">
            <dt>Genel toplam</dt>
            <dd className="font-mono">{formatQuoteAmountTr(quote.amount)}</dd>
          </div>
        </dl>

        {quote.note ? (
          <section className="mt-6">
            <p className="text-[11px] font-bold tracking-widest text-neutral-500 uppercase">
              Not
            </p>
            <p className="mt-1 whitespace-pre-line">{quote.note}</p>
          </section>
        ) : null}

        {quote.validUntil ? (
          <p className="mt-6 text-xs text-neutral-600">
            Bu teklif {formatDocDate(quote.validUntil)} tarihine kadar
            geçerlidir.
          </p>
        ) : null}

        <footer className="mt-12 grid grid-cols-2 gap-10 text-center text-xs">
          <div>
            <div className="h-14" />
            <p className="border-t border-neutral-400 pt-1">Teklifi veren</p>
          </div>
          <div>
            <div className="h-14" />
            <p className="border-t border-neutral-400 pt-1">Müşteri onayı</p>
          </div>
        </footer>
      </article>
    </div>
  )
}
