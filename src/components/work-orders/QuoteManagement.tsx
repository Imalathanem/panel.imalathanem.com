import { zodResolver } from '@hookform/resolvers/zod'
import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { Check, Plus, Printer, RotateCcw, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import {
  type Control,
  Controller,
  type FieldErrors,
  type UseFormSetValue,
  useForm,
  useWatch,
} from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import {
  type MeasuredLinesForm,
  OlcuLineEditor,
} from '@/components/work-orders/steps/OlcuLineEditor'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { StatusChip } from '@/components/ui/status-chip'
import { Textarea } from '@/components/ui/textarea'
import {
  emptyOlcuLine,
  formatOlcuMeasureTr,
  olcuLineMeasure,
  savedOlcuLines,
  serializeOlcuLine,
  sumOlcuLineTotals,
} from '@/lib/olcu-line'
import { computeQuoteTotals, QUOTE_VAT_LABELS } from '@/lib/quote'
import { cn } from '@/lib/utils'
import {
  formatDateTimeTr,
  formatDateTr,
  formatQuoteAmountTr,
} from '@/lib/work-order'
import {
  createQuoteSchema,
  type CreateQuoteFormValues,
} from '@/schemas/work-order.schema'
import { workOrdersService } from '@/services/work-orders.service'
import {
  type CreateQuoteInput,
  QUOTE_VAT_RATES,
  type QuoteStatus,
  type QuoteVatRate,
  type WorkOrder,
  type WorkOrderQuote,
} from '@/types/work-order.types'

const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  beklemede: 'Beklemede',
  onaylandi: 'Onaylandı',
  reddedildi: 'Reddedildi',
}

const QUOTE_STATUS_TONE: Record<QuoteStatus, 'wait' | 'run' | 'ok'> = {
  beklemede: 'wait',
  onaylandi: 'ok',
  reddedildi: 'run',
}

/** Yeni teklifin varsayılan geçerlilik süresi. */
const DEFAULT_VALIDITY_DAYS = 15

interface QuoteManagementProps {
  order: WorkOrder
  canManage: boolean
}

/** Teklif değişince iş emri, liste, özet, denetim ve cari ekranları tazelenir. */
function refreshAfterQuoteChange(queryClient: QueryClient, updated: WorkOrder) {
  queryClient.setQueryData(['work-orders', 'detail', updated.id], updated)
  void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
  void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
  void queryClient.invalidateQueries({ queryKey: ['audit'] })
  if (updated.customerId) {
    void queryClient.invalidateQueries({
      queryKey: ['accounts', 'detail', updated.customerId],
    })
    void queryClient.invalidateQueries({ queryKey: ['accounts', 'list'] })
    void queryClient.invalidateQueries({ queryKey: ['accounts', 'stats'] })
  }
}

/**
 * Bir iş emrine birden fazla teklif girilir, biri onaylanır ve iş o teklifle
 * yürür. Aynı anda yalnızca tek teklif onaylı olabilir — yeni bir teklif
 * onaylandığında öncekisi reddedilmiş sayılmaz, beklemeye döner.
 *
 * Yeni teklif ölçü adımındaki satırlarla dolu açılır; teklifçi fiyatı,
 * iskontoyu ve KDV'yi netleştirir. Ölçü yoksa tek tutarla girilir.
 */
export function QuoteManagement({ order, canManage }: QuoteManagementProps) {
  const [adding, setAdding] = useState(false)
  const quotes = order.quotes

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Teklifler
        </h3>
        {canManage && !adding ? (
          <Button type="button" size="sm" onClick={() => setAdding(true)}>
            <Plus className="mr-1.5 size-4" aria-hidden="true" />
            Teklif hazırla
          </Button>
        ) : null}
      </div>

      {order.approvedAmount !== null ? (
        <div className="rounded-md border border-status-ok/30 bg-status-ok/5 px-4 py-3">
          <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Onaylanan teklif
          </p>
          <p className="mono mt-0.5 text-2xl font-semibold tracking-tight">
            {formatQuoteAmountTr(order.approvedAmount)}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Teklifi hazırlayıp müşteriye yazdırın ya da PDF olarak gönderin.
          Müşteri kabul edince “Onayla” deyin; iş onaylanan teklifle yürür.
        </p>
      )}

      {adding ? (
        <AddQuoteForm order={order} onDone={() => setAdding(false)} />
      ) : null}

      {quotes.length > 0 ? (
        <ul className="space-y-3">
          {quotes.map((quote) => (
            <QuoteRow
              key={quote.id}
              workOrderId={order.id}
              quote={quote}
              canManage={canManage}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {canManage
            ? 'Teklif eklendiğinde burada listelenir.'
            : 'Bu iş emrine teklif girilmemiş.'}
        </p>
      )}
    </div>
  )
}

function QuoteRow({
  workOrderId,
  quote,
  canManage,
}: {
  workOrderId: string
  quote: WorkOrderQuote
  canManage: boolean
}) {
  const queryClient = useQueryClient()

  const decideMutation = useMutation({
    mutationFn: (status: QuoteStatus) =>
      workOrdersService.decideQuote(workOrderId, quote.id, status),
    onSuccess: (updated, status) => {
      refreshAfterQuoteChange(queryClient, updated)
      if (!updated.customerId && status === 'onaylandi') {
        toast.warning('Teklif onaylandı; muhasebe için cari müşteri seçin')
      }
      toast.success(`Teklif #${quote.no} ${QUOTE_STATUS_LABELS[status]}`)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => workOrdersService.deleteQuote(workOrderId, quote.id),
    onSuccess: (updated) => {
      refreshAfterQuoteChange(queryClient, updated)
      toast.success(`Teklif #${quote.no} silindi`)
    },
  })

  const pending = decideMutation.isPending || deleteMutation.isPending
  const approved = quote.status === 'onaylandi'
  const hasBreakdown = quote.discount > 0 || quote.vatAmount > 0

  return (
    <li
      className={cn(
        'rounded-md border px-4 py-3',
        approved ? 'border-status-ok/40 bg-status-ok/5' : 'border-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className="mono text-muted-foreground">#{quote.no}</span>
            {quote.title || 'Teklif'}
            <StatusChip tone={QUOTE_STATUS_TONE[quote.status]}>
              {QUOTE_STATUS_LABELS[quote.status]}
            </StatusChip>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {quote.createdBy}
            {' · '}
            <span className="mono">{formatDateTimeTr(quote.createdAt)}</span>
            {quote.validUntil ? (
              <>
                {' · geçerlilik '}
                <span className="mono">{formatDateTr(quote.validUntil)}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="text-right">
          <p className="mono text-lg font-semibold whitespace-nowrap">
            {formatQuoteAmountTr(quote.amount)}
          </p>
          <p className="text-xs text-muted-foreground">
            {quote.vatRate > 0 ? 'KDV dahil' : 'KDV yok'}
          </p>
        </div>
      </div>

      {quote.lines.length > 0 ? (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {quote.lines.length} kalem
          </summary>
          <ul className="mt-1.5 space-y-1">
            {quote.lines.map((line, index) => (
              <li
                key={index}
                className="flex flex-wrap justify-between gap-x-4 border-b border-border/50 pb-1 last:border-0"
              >
                <span>
                  {line.productName}{' '}
                  <span className="text-muted-foreground">
                    ·{' '}
                    {formatOlcuMeasureTr(
                      olcuLineMeasure(toMeasureInput(line)),
                      line.unit,
                    )}
                    {line.unitPrice !== null
                      ? ` × ${formatQuoteAmountTr(line.unitPrice)}`
                      : null}
                  </span>
                </span>
                <span className="mono">
                  {formatQuoteAmountTr(line.lineTotal)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {hasBreakdown ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Ara toplam{' '}
          <span className="mono">{formatQuoteAmountTr(quote.subtotal)}</span>
          {quote.discount > 0 ? (
            <>
              {' · İskonto '}
              <span className="mono">
                −{formatQuoteAmountTr(quote.discount)}
              </span>
            </>
          ) : null}
          {quote.vatAmount > 0 ? (
            <>
              {` · KDV %${quote.vatRate} `}
              <span className="mono">
                {formatQuoteAmountTr(quote.vatAmount)}
              </span>
            </>
          ) : null}
        </p>
      ) : null}

      {quote.note ? <p className="mt-2 text-sm">{quote.note}</p> : null}

      {quote.decidedBy && quote.decidedAt ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Karar: {quote.decidedBy}
          {' · '}
          <span className="mono">{formatDateTimeTr(quote.decidedAt)}</span>
        </p>
      ) : null}

      {canManage ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {!approved ? (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => decideMutation.mutate('onaylandi')}
            >
              <Check className="mr-1.5 size-4" aria-hidden="true" />
              Onayla
            </Button>
          ) : null}
          {quote.status === 'beklemede' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => decideMutation.mutate('reddedildi')}
            >
              <X className="mr-1.5 size-4" aria-hidden="true" />
              Reddet
            </Button>
          ) : null}
          {quote.status !== 'beklemede' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => decideMutation.mutate('beklemede')}
            >
              <RotateCcw className="mr-1.5 size-4" aria-hidden="true" />
              Beklemeye al
            </Button>
          ) : null}
          <Button asChild size="sm" variant="outline">
            <a
              href={`/is-emirleri/${workOrderId}/teklif/${quote.id}`}
              target="_blank"
              rel="noopener"
            >
              <Printer className="mr-1.5 size-4" aria-hidden="true" />
              Yazdır / PDF
            </a>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => deleteMutation.mutate()}
          >
            <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
            Sil
          </Button>
        </div>
      ) : null}
    </li>
  )
}

/** Kayıtlı kalem (null alanlı) ölçü hesabının form biçimine çevrilir. */
function toMeasureInput(line: WorkOrderQuote['lines'][number]) {
  return {
    unit: line.unit,
    width: line.width ?? ('' as const),
    length: line.length ?? ('' as const),
    quantity: line.quantity ?? ('' as const),
  }
}

function defaultValidUntil(): string {
  const date = new Date()
  date.setDate(date.getDate() + DEFAULT_VALIDITY_DAYS)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function AddQuoteForm({
  order,
  onDone,
}: {
  order: WorkOrder
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const olcuLines = savedOlcuLines(
    order.steps.find((step) => step.key === 'olcu')?.data,
  )

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateQuoteFormValues>({
    resolver: zodResolver(createQuoteSchema),
    defaultValues: {
      title: '',
      mode: olcuLines.length > 0 ? 'kalemli' : 'tutar',
      lines: olcuLines.length > 0 ? olcuLines : [emptyOlcuLine()],
      amount: '',
      discount: '',
      vatRate: 20,
      validUntil: defaultValidUntil(),
      note: '',
    },
  })

  const mode = useWatch({ control, name: 'mode' })
  const lines = useWatch({ control, name: 'lines' })
  const amount = useWatch({ control, name: 'amount' })
  const discount = useWatch({ control, name: 'discount' })
  const vatRate = useWatch({ control, name: 'vatRate' }) as QuoteVatRate

  const subtotal =
    mode === 'kalemli' ? sumOlcuLineTotals(lines ?? []) : Number(amount || 0)
  const totals = computeQuoteTotals(subtotal, Number(discount || 0), vatRate)

  const addMutation = useMutation({
    mutationFn: (payload: CreateQuoteInput) =>
      workOrdersService.addQuote(order.id, payload),
    onSuccess: (updated) => {
      refreshAfterQuoteChange(queryClient, updated)
      toast.success('Teklif kaydedildi')
      onDone()
    },
  })

  return (
    <form
      className="space-y-4 rounded-md border border-border bg-background p-4"
      onSubmit={(event) => {
        event.stopPropagation()
        void handleSubmit((values) =>
          addMutation.mutate({
            title: values.title || '',
            ...(values.mode === 'kalemli'
              ? { lines: values.lines.map(serializeOlcuLine) }
              : { amount: Number(values.amount) }),
            discount: values.discount === '' ? 0 : values.discount,
            vatRate: values.vatRate as QuoteVatRate,
            validUntil: values.validUntil || null,
            note: values.note || null,
          }),
        )(event)
      }}
    >
      <Controller
        name="title"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            value={field.value ?? ''}
            id="quote-title"
            label="Başlık (opsiyonel)"
            placeholder="Örn. Mutfak dolabı"
            error={errors.title?.message}
          />
        )}
      />

      <Controller
        name="mode"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <Label>Teklif biçimi</Label>
            <div className="flex flex-wrap gap-2" role="group">
              <Button
                type="button"
                size="sm"
                variant={field.value === 'kalemli' ? 'default' : 'outline'}
                aria-pressed={field.value === 'kalemli'}
                onClick={() => field.onChange('kalemli')}
              >
                Kalem kalem
              </Button>
              <Button
                type="button"
                size="sm"
                variant={field.value === 'tutar' ? 'default' : 'outline'}
                aria-pressed={field.value === 'tutar'}
                onClick={() => field.onChange('tutar')}
              >
                Tek tutar
              </Button>
            </div>
            {field.value === 'kalemli' && olcuLines.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                Kalemler ölçü adımından geldi.
              </p>
            ) : null}
          </div>
        )}
      />

      {mode === 'kalemli' ? (
        <>
          <OlcuLineEditor
            control={control as unknown as Control<MeasuredLinesForm>}
            setValue={setValue as unknown as UseFormSetValue<MeasuredLinesForm>}
            errors={errors as FieldErrors<MeasuredLinesForm>}
            readOnly={false}
            onDirtyChange={() => {}}
            variant="teklif"
          />
          {errors.lines?.message ? (
            <p className="text-[0.8rem] font-medium text-destructive">
              {errors.lines.message}
            </p>
          ) : null}
        </>
      ) : (
        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value}
              id="quote-amount"
              label="Tutar (TL, KDV hariç)"
              type="number"
              min={0}
              step="0.01"
              error={errors.amount?.message}
            />
          )}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="discount"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value}
              id="quote-discount"
              label="İskonto (TL, opsiyonel)"
              type="number"
              min={0}
              step="0.01"
              error={errors.discount?.message}
            />
          )}
        />
        <Controller
          name="vatRate"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="quote-vat">KDV</Label>
              <Select
                id="quote-vat"
                value={String(field.value)}
                onChange={(event) => field.onChange(Number(event.target.value))}
              >
                {QUOTE_VAT_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {QUOTE_VAT_LABELS[rate]}
                  </option>
                ))}
              </Select>
            </div>
          )}
        />
      </div>

      <dl className="space-y-1 rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Ara toplam</dt>
          <dd className="mono">{formatQuoteAmountTr(totals.subtotal)}</dd>
        </div>
        {totals.discount > 0 ? (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">İskonto</dt>
            <dd className="mono">−{formatQuoteAmountTr(totals.discount)}</dd>
          </div>
        ) : null}
        {vatRate > 0 ? (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">KDV (%{vatRate})</dt>
            <dd className="mono">{formatQuoteAmountTr(totals.vatAmount)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4 border-t border-primary/20 pt-1.5">
          <dt className="font-semibold">Genel toplam</dt>
          <dd className="mono text-xl font-semibold">
            {formatQuoteAmountTr(totals.amount)}
          </dd>
        </div>
      </dl>

      <Controller
        name="validUntil"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            value={field.value ?? ''}
            id="quote-valid-until"
            label="Geçerlilik tarihi (opsiyonel)"
            type="date"
            error={errors.validUntil?.message}
          />
        )}
      />
      <Controller
        name="note"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="quote-note">Müşteriye not (opsiyonel)</Label>
            <Textarea
              id="quote-note"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              rows={2}
              placeholder="Örn. Montaj dahildir, teslim 3 hafta."
            />
          </div>
        )}
      />

      <FormError error={addMutation.error} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" size="sm" disabled={addMutation.isPending}>
          {addMutation.isPending ? 'Kaydediliyor...' : 'Teklifi kaydet'}
        </Button>
      </div>
    </form>
  )
}
