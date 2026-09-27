import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { StatusChip } from '@/components/ui/status-chip'
import { Textarea } from '@/components/ui/textarea'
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
import type {
  QuoteStatus,
  WorkOrder,
  WorkOrderQuote,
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

interface QuoteManagementProps {
  order: WorkOrder
  canManage: boolean
}

/**
 * Bir iş emrine birden fazla teklif girilir, biri onaylanır ve iş o teklifle
 * yürür. Aynı anda yalnızca tek teklif onaylı olabilir — yeni bir teklif
 * onaylandığında öncekisi reddedilmiş sayılmaz, beklemeye döner.
 *
 * Teklif adımının içinde veya eski (adımsız) kayıtlarda süreç kartında
 * kullanılır; ayrı sayfa bölümü olarak çizilmez.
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
            Teklif ekle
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
          Henüz onaylanmış teklif yok. İş, onaylanan teklifle yürütülür.
        </p>
      )}

      {adding ? (
        <AddQuoteForm
          workOrderId={order.id}
          onDone={() => setAdding(false)}
        />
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
      queryClient.setQueryData(['work-orders', 'detail', workOrderId], updated)
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      if (updated.customerId) {
        void queryClient.invalidateQueries({
          queryKey: ['accounts', 'detail', updated.customerId],
        })
        void queryClient.invalidateQueries({ queryKey: ['accounts', 'list'] })
        void queryClient.invalidateQueries({ queryKey: ['accounts', 'stats'] })
      } else if (status === 'onaylandi') {
        toast.warning('Teklif onaylandı; muhasebe için cari müşteri seçin')
      }
      toast.success(`Teklif #${quote.no} ${QUOTE_STATUS_LABELS[status]}`)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => workOrdersService.deleteQuote(workOrderId, quote.id),
    onSuccess: (updated) => {
      queryClient.setQueryData(['work-orders', 'detail', workOrderId], updated)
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
      toast.success(`Teklif #${quote.no} silindi`)
    },
  })

  const pending = decideMutation.isPending || deleteMutation.isPending

  const approved = quote.status === 'onaylandi'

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
        <p className="mono text-lg font-semibold whitespace-nowrap">
          {formatQuoteAmountTr(quote.amount)}
        </p>
      </div>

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
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => deleteMutation.mutate()}
          >
            <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
            Sil
          </Button>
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
        </div>
      ) : null}
    </li>
  )
}

function AddQuoteForm({
  workOrderId,
  onDone,
}: {
  workOrderId: string
  onDone: () => void
}) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateQuoteFormValues>({
    resolver: zodResolver(createQuoteSchema),
    defaultValues: {
      title: '',
      amount: 0,
      validUntil: '',
      note: '',
    },
  })

  const addMutation = useMutation({
    mutationFn: workOrdersService.addQuote.bind(null, workOrderId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['work-orders', 'detail', workOrderId], updated)
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      toast.success('Teklif eklendi')
      reset()
      onDone()
    },
  })

  return (
    <form
      className="space-y-3 rounded-md border border-border bg-background p-4"
      onSubmit={(event) => {
        event.stopPropagation()
        void handleSubmit((values) =>
          addMutation.mutate({
            title: values.title || '',
            amount: values.amount,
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
            error={errors.title?.message}
          />
        )}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="quote-amount"
              label="Tutar (TL)"
              type="number"
              min={0}
              step="0.01"
              error={errors.amount?.message}
            />
          )}
        />
        <Controller
          name="validUntil"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              value={field.value ?? ''}
              id="quote-valid-until"
              label="Geçerlilik (opsiyonel)"
              type="date"
              error={errors.validUntil?.message}
            />
          )}
        />
      </div>
      <Controller
        name="note"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="quote-note">Not (opsiyonel)</Label>
            <Textarea
              id="quote-note"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              rows={2}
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
          {addMutation.isPending ? 'Ekleniyor...' : 'Teklifi kaydet'}
        </Button>
      </div>
    </form>
  )
}
