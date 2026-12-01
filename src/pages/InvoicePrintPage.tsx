import { useQuery } from '@tanstack/react-query'
import { Printer, X } from 'lucide-react'
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { InvoiceDocument } from '@/components/accounting/InvoiceDocument'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { invoicesService } from '@/services/invoices.service'

/** Panel kabugu olmadan fatura ciktisi; yuklenince yazdir penceresi bir kez acilir. */
export function InvoicePrintPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const query = useQuery({
    queryKey: ['invoices', 'detail', id],
    queryFn: () => invoicesService.getById(id),
    enabled: Boolean(id),
  })
  const invoice = query.data

  useEffect(() => {
    if (!invoice) return
    const previous = document.title
    // PDF dosya adi belge basligindan gelir.
    document.title = `Fatura ${invoice.number ?? 'taslak'}`
    const timer = window.setTimeout(() => window.print(), 300)
    return () => {
      window.clearTimeout(timer)
      document.title = previous
    }
  }, [invoice])

  if (query.isPending) {
    return <p className="p-8 text-sm text-muted-foreground">Yükleniyor...</p>
  }
  if (!invoice) {
    return (
      <p className="p-8 text-sm text-muted-foreground">Fatura bulunamadı.</p>
    )
  }

  return (
    <div className="min-h-screen bg-muted/40 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] justify-end gap-2 px-4 print:hidden">
        <Button type="button" variant="outline" onClick={() => window.close()}>
          <X className="mr-1.5 size-4" aria-hidden="true" />
          Kapat
        </Button>
        <Button type="button" onClick={() => window.print()}>
          <Printer className="mr-1.5 size-4" aria-hidden="true" />
          Yazdır / PDF
        </Button>
      </div>
      <InvoiceDocument
        invoice={invoice}
        seller={profile?.organization.billing ?? null}
      />
    </div>
  )
}
