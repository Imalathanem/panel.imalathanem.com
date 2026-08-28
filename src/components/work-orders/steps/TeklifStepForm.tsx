import { formatQuoteAmountTr } from '@/lib/work-order'
import type { StepFormProps } from './step-form.types'

/**
 * Teklif adımının kendi alanı yok: adım, iş emrinde onaylanmış bir teklif
 * bulunduğunda tamamlanır. Teklif girişi "Teklifler" bölümünde yapılır —
 * burada tekrar çizilmez, tek bir teklif akışı vardır. Sıra bu adımdaysa
 * detay sayfası o bölümü sürecin hemen altına taşır.
 */
export function TeklifStepForm({
  formId,
  order,
  onSave,
}: StepFormProps) {
  const approved = order.quotes.find(
    (quote) => quote.id === order.approvedQuoteId,
  )

  return (
    <form
      id={formId}
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        onSave({})
      }}
    >
      {approved ? (
        <div className="rounded-md border border-status-ok/40 bg-status-ok/5 px-3 py-2 text-sm">
          <p className="font-medium">
            {approved.title || `Teklif #${approved.no}`} onaylandı
          </p>
          <p className="mono mt-0.5 text-muted-foreground">
            {formatQuoteAmountTr(approved.amount)}
          </p>
        </div>
      ) : (
        <p className="rounded-md border border-status-run/35 bg-status-run/10 px-3 py-2 text-sm text-status-run-text">
          Bu adımı kaydetmek için Teklifler bölümünden bir teklif girip
          onaylayın.
        </p>
      )}

    </form>
  )
}
