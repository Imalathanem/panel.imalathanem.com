import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { PageHeader } from '@/components/PageHeader'

export function InvoiceDetailPage() {
  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader title="Fatura" />
    </div>
  )
}
