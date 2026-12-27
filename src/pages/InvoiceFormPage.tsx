import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { toast } from 'sonner'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { InvoiceLinesEditor } from '@/components/accounting/InvoiceLinesEditor'
import { InvoiceTotals } from '@/components/accounting/InvoiceTotals'
import { CustomerPicker } from '@/components/customers/CustomerPicker'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api'
import { INVOICE_TYPE_LABELS } from '@/lib/invoice'
import { computeInvoice } from '@/lib/invoice-math'
import { tlToKurus } from '@/lib/money'
import {
  emptyLine,
  fromInvoice,
  invoiceFormSchema,
  toPayload,
  type InvoiceFormValues,
} from '@/schemas/invoice.schema'
import { accountsService } from '@/services/accounts.service'
import { invoicesService } from '@/services/invoices.service'
import type { Invoice, InvoiceType } from '@/types/invoice.types'

const today = () => new Date().toISOString().slice(0, 10)

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function hasAdvanced(values: InvoiceFormValues): boolean {
  return (
    values.type !== 'SATIS' ||
    values.discountTotal > 0 ||
    values.lines.some(
      (line) =>
        line.discountRate > 0 ||
        line.withholdingCode !== null ||
        line.vatExemptionCode !== null ||
        line.specialBase !== null,
    )
  )
}

export function InvoiceFormPage() {
  const { id } = useParams<{ id: string }>()
  const invoiceQuery = useQuery({
    queryKey: ['invoices', 'detail', id],
    queryFn: () => invoicesService.getById(id!),
    enabled: Boolean(id),
  })
  // Adres yalnızca cari kimliğini taşır; ad adrese yazılmaz (Clarity kaydeder).
  const [searchParams] = useSearchParams()
  const customerId = id ? null : searchParams.get('customerId')
  const presetQuery = useQuery({
    queryKey: ['accounts', 'detail', customerId],
    queryFn: () => accountsService.getById(customerId!),
    enabled: Boolean(customerId),
  })

  if (id) {
    if (!invoiceQuery.data) {
      return (
        <div className="space-y-6">
          <AccountingTabs />
          {invoiceQuery.isError ? (
            <FormError error={invoiceQuery.error} />
          ) : (
            <Skeleton className="h-64 w-full" />
          )}
        </div>
      )
    }
    if (invoiceQuery.data.status !== 'taslak') {
      return <Navigate to={`/cari/faturalar/${id}`} replace />
    }
    return <InvoiceForm key={id} invoice={invoiceQuery.data} />
  }
  if (customerId && !presetQuery.data) {
    return (
      <div className="space-y-6">
        <AccountingTabs />
        {presetQuery.isError ? (
          <FormError error={presetQuery.error} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </div>
    )
  }
  return <InvoiceForm key={customerId} presetCustomer={presetQuery.data} />
}

function InvoiceForm({
  invoice,
  presetCustomer,
}: {
  invoice?: Invoice
  presetCustomer?: { id: string; name: string }
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  // Kes onayi dogrulanmis degerlerle calisir (getValues ham string doner).
  const [toIssue, setToIssue] = useState<InvoiceFormValues | null>(null)

  const initial = useMemo<InvoiceFormValues>(() => {
    if (invoice) return fromInvoice(invoice)
    return {
      direction: searchParams.get('direction') === 'alis' ? 'alis' : 'satis',
      type: 'SATIS',
      customer: presetCustomer
        ? { id: presetCustomer.id, name: presetCustomer.name }
        : null,
      issueDate: today(),
      dueDate: '',
      currency: 'TRY',
      exchangeRate: null,
      lines: [emptyLine()],
      discountTotal: 0,
      workOrderId: searchParams.get('workOrderId'),
      refInvoiceId: null,
      note: '',
    }
  }, [invoice, presetCustomer, searchParams])

  const [advanced, setAdvanced] = useState(() => hasAdvanced(initial))

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, dirtyFields },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: initial,
  })

  const [customer, direction, currency, issueDate, lines, discountTotal, type] =
    useWatch({
      control,
      name: [
        'customer',
        'direction',
        'currency',
        'issueDate',
        'lines',
        'discountTotal',
        'type',
      ],
    })

  // Cari secilince para birimi ve varsayilan vade cariden gelir.
  const customerQuery = useQuery({
    queryKey: ['accounts', 'detail', customer?.id],
    queryFn: () => accountsService.getById(customer!.id),
    enabled: Boolean(customer?.id),
  })
  useEffect(() => {
    const party = customerQuery.data
    if (!party) return
    if (getValues('currency') !== party.currency) {
      setValue('currency', party.currency)
    }
    if (party.paymentTermDays && !dirtyFields.dueDate && issueDate) {
      setValue('dueDate', addDays(issueDate, party.paymentTermDays))
    }
  }, [customerQuery.data, issueDate, dirtyFields.dueDate, getValues, setValue])

  // Tevkifat kodlu kalem varsa tur TEVKIFAT; kalmazsa SATIS'e doner.
  const hasWithholding = (lines ?? []).some((line) => line.withholdingCode)
  useEffect(() => {
    if (hasWithholding && type === 'SATIS') setValue('type', 'TEVKIFAT')
    if (!hasWithholding && type === 'TEVKIFAT') setValue('type', 'SATIS')
  }, [hasWithholding, type, setValue])

  // Canli toplam: kesin deger sunucudan gelir.
  const preview = useMemo(() => {
    try {
      return computeInvoice(
        (lines ?? []).map((line) => ({
          quantity: Number(line.quantity) || 0,
          unitPrice: tlToKurus(Number(line.unitPrice) || 0),
          discountRate: Number(line.discountRate) || 0,
          vatRate: Number(line.vatRate) || 0,
          withholdingRate:
            line.withholdingRate === null ? null : Number(line.withholdingRate),
          specialBase:
            line.specialBase === null || line.specialBase === undefined
              ? null
              : tlToKurus(Number(line.specialBase)),
        })),
        tlToKurus(Number(discountTotal) || 0),
      )
    } catch (error) {
      return error instanceof Error ? error.message : 'Hesaplanamadı'
    }
  }, [lines, discountTotal])

  const refQuery = useQuery({
    queryKey: ['invoices', 'list', 'ref', customer?.id, direction],
    queryFn: () =>
      invoicesService.list({
        customerId: customer!.id,
        direction: direction === 'satis' ? 'alis' : 'satis',
        status: 'kesildi',
        pageSize: 50,
      }),
    enabled: advanced && type === 'IADE' && Boolean(customer?.id),
  })

  const save = async (values: InvoiceFormValues) => {
    const payload = toPayload(values)
    return invoice
      ? invoicesService.update(invoice.id, payload)
      : invoicesService.create(payload)
  }

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['invoices'] })
    void queryClient.invalidateQueries({ queryKey: ['accounts'] })
  }

  const saveMutation = useMutation({
    mutationFn: save,
    onSuccess: (saved) => {
      invalidate()
      toast.success('Taslak kaydedildi')
      navigate(`/cari/faturalar/${saved.id}`)
    },
  })

  const issueMutation = useMutation({
    mutationFn: async (values: InvoiceFormValues) => {
      const saved = await save(values)
      return invoicesService.issue(saved.id)
    },
    onSuccess: (issued) => {
      invalidate()
      toast.success('Fatura kesildi')
      navigate(`/cari/faturalar/${issued.id}`)
    },
    onSettled: () => setToIssue(null),
  })

  const error = saveMutation.error ?? issueMutation.error
  const billingMissing =
    error && getApiErrorMessage(error).includes('Fatura bilgileri')

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        title={
          invoice
            ? 'Fatura taslağını düzenle'
            : direction === 'alis'
              ? 'Alış faturası gir'
              : 'Yeni satış faturası'
        }
        breadcrumb={<Link to="/cari/faturalar">Faturalar</Link>}
      />

      <form
        className="space-y-6"
        onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
      >
        <div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Controller
              name="customer"
              control={control}
              render={({ field }) => (
                <CustomerPicker
                  id="invoice-customer"
                  label={direction === 'alis' ? 'Tedarikçi' : 'Müşteri'}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.customer?.message}
                />
              )}
            />
          </div>
          <FormField
            id="invoice-issue-date"
            label="Fatura tarihi"
            type="date"
            error={errors.issueDate?.message}
            {...register('issueDate')}
          />
          <FormField
            id="invoice-due-date"
            label="Vade"
            type="date"
            {...register('dueDate')}
          />
          {currency !== 'TRY' ? (
            <FormField
              id="invoice-rate"
              label={`Kur (1 ${currency} = ? TL)`}
              type="number"
              step="0.000001"
              error={errors.exchangeRate?.message}
              {...register('exchangeRate', {
                setValueAs: (v: unknown) =>
                  v === '' || v === null ? null : Number(v),
              })}
            />
          ) : null}
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            role="switch"
            checked={advanced}
            onChange={(event) => setAdvanced(event.target.checked)}
          />
          Gelişmiş
        </label>

        {advanced ? (
          <div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="invoice-type">Fatura türü</Label>
              <Select id="invoice-type" {...register('type')}>
                {(Object.keys(INVOICE_TYPE_LABELS) as InvoiceType[]).map(
                  (value) => (
                    <option key={value} value={value}>
                      {INVOICE_TYPE_LABELS[value]}
                    </option>
                  ),
                )}
              </Select>
            </div>
            <FormField
              id="invoice-discount"
              label="Genel iskonto (tutar)"
              type="number"
              step="0.01"
              min={0}
              {...register('discountTotal')}
            />
            {type === 'IADE' ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="invoice-ref">İade edilen fatura</Label>
                <Select
                  id="invoice-ref"
                  {...register('refInvoiceId', {
                    setValueAs: (v: string) => v || null,
                  })}
                >
                  <option value="">Seçin</option>
                  {refQuery.data?.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.number}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
        ) : null}

        <InvoiceLinesEditor
          control={control}
          register={register}
          setValue={setValue}
          errors={errors}
          advanced={advanced}
          amounts={typeof preview === 'string' ? null : preview.lines}
          currency={currency}
        />
        {errors.lines?.message ? (
          <p className="text-sm text-destructive">{errors.lines.message}</p>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex w-full max-w-md flex-col gap-2">
            <Label htmlFor="invoice-note">Not</Label>
            <Textarea id="invoice-note" rows={3} {...register('note')} />
          </div>
          {typeof preview === 'string' ? (
            <p className="text-sm text-destructive">{preview}</p>
          ) : (
            <InvoiceTotals totals={preview.totals} currency={currency} />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <FormError error={error} />
          {billingMissing ? (
            <Link to="/ayarlar" className="text-sm underline">
              Ayarlara git
            </Link>
          ) : null}
          <Button
            type="submit"
            variant="outline"
            disabled={saveMutation.isPending || issueMutation.isPending}
          >
            {saveMutation.isPending ? 'Kaydediliyor...' : 'Taslak kaydet'}
          </Button>
          <Button
            type="button"
            disabled={saveMutation.isPending || issueMutation.isPending}
            onClick={handleSubmit((values) => setToIssue(values))}
          >
            Kes
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={toIssue !== null}
        onOpenChange={(open) => {
          if (!open) setToIssue(null)
        }}
        title="Fatura kesilsin mi?"
        description="Kesilen fatura düzenlenemez. Devam edilsin mi?"
        confirmLabel="Kes"
        pending={issueMutation.isPending}
        error={issueMutation.error}
        onConfirm={() => {
          if (toIssue) issueMutation.mutate(toIssue)
        }}
      />
    </div>
  )
}
