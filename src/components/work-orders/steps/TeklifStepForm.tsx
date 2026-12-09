import { useAuth } from '@/hooks/useAuth'
import { canManageQuotes, canViewQuotes } from '@/lib/permissions'
import { QuoteManagement } from '@/components/work-orders/QuoteManagement'
import type { StepFormProps } from './step-form.types'

/**
 * Teklif adımı: ekleme, listeleme ve onay/red bu formun içinde yapılır.
 * Adım gövdesi boştur; tamamlanmak için iş emrinde onaylı bir teklif gerekir.
 */
export function TeklifStepForm({ formId, order, onSave }: StepFormProps) {
  const { profile } = useAuth()
  const canManage = canManageQuotes(profile?.user)

  if (!canViewQuotes(profile?.user)) return null

  return (
    <div className="space-y-4">
      <QuoteManagement order={order} canManage={canManage} />

      {!order.approvedQuoteId ? (
        <p className="rounded-md border border-status-run/35 bg-status-run/10 px-3 py-2 text-sm text-status-run-text">
          Müşteri teklifi kabul edince “Onayla”ya basın; bu adım kendiliğinden
          tamamlanır.
        </p>
      ) : null}

      {/*
        Adım kaydı sihirbazdaki form={formId} ile bağlanır. Teklif ekleme
        formu ayrı olduğu için burada iç içe <form> kullanılmaz — aksi halde
        tarayıcı dış formu gönderir ve sayfa yenilenir.
      */}
      <form
        id={formId}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault()
          onSave({})
        }}
      />
    </div>
  )
}
