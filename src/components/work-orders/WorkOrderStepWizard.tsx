import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { ProcessRail } from '@/components/process/ProcessRail'
import { STEP_FORMS } from '@/components/work-orders/steps'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { canSaveWorkOrderStep } from '@/lib/permissions'
import { PROCESS_STEP_LABELS, type ProcessStep } from '@/lib/process'
import { formatDateTimeTr } from '@/lib/work-order'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

interface WorkOrderStepWizardProps {
  order: WorkOrder
}

/**
 * İş emri adım adım doldurulur. Önceki adıma her zaman dönülebilir; sonraki
 * adıma ancak bulunulan adım kaydedildikten sonra geçilir. Aynı kural sunucuda
 * da uygulanır (PUT /work-orders/:id/steps/:key) — buton kilidi tek başına
 * güvenlik değildir.
 */
export function WorkOrderStepWizard({ order }: WorkOrderStepWizardProps) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const steps = order.steps

  // Devam eden adım: tamamlanmamış ilk adım. Hepsi bittiyse sonuncusu görünür.
  const pendingIndex = steps.findIndex((step) => step.status !== 'tamamlandi')
  const currentIndex = pendingIndex < 0 ? steps.length - 1 : pendingIndex
  const allDone = pendingIndex < 0

  const [requestedIndex, setRequestedIndex] = useState(currentIndex)
  const [dirty, setDirty] = useState(false)

  // Devam eden adım ilerlediyse (adım kaydı ya da teklif onayıyla sunucuda
  // tamamlandıysa) ve kullanıcı o adıma bakıyorsa, görünüm de ilerler.
  const [followedIndex, setFollowedIndex] = useState(currentIndex)
  if (followedIndex !== currentIndex) {
    setFollowedIndex(currentIndex)
    if (requestedIndex === followedIndex && currentIndex > followedIndex) {
      setRequestedIndex(currentIndex)
      setDirty(false)
    }
  }

  // Adım seti değişebilir; görünüm sınırların dışına taşmasın (render'da kırp).
  const viewIndex = Math.min(requestedIndex, Math.max(steps.length - 1, 0))

  /** Gezinme formu yeniden kurar: kaydedilmemiş değişiklikler düşer. */
  const goTo = (index: number) => {
    setRequestedIndex(index)
    setDirty(false)
  }

  const saveMutation = useMutation({
    mutationFn: (variables: {
      key: ProcessStep
      payload: Record<string, unknown>
    }) =>
      workOrdersService.saveStep(order.id, variables.key, variables.payload),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(['work-orders', 'detail', order.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['work-orders', 'stats'] })
      setDirty(false)
      toast.success(`${PROCESS_STEP_LABELS[variables.key]} adımı kaydedildi`)
      // Sonraki adıma geçiş yukarıdaki takip ile yapılır.
    },
  })

  const completedSteps = useMemo(
    () =>
      steps
        .filter((step) => step.status === 'tamamlandi')
        .map((step) => step.key),
    [steps],
  )

  const selectableSteps = useMemo(
    () =>
      steps
        .slice(0, currentIndex + 1)
        // Kirli formdan ileri gidilemez; geri dönüş her zaman serbest.
        .filter((_, index) => !dirty || index <= viewIndex)
        .map((step) => step.key),
    [steps, currentIndex, dirty, viewIndex],
  )

  const step = steps[viewIndex]
  if (!step) return null

  const entry = STEP_FORMS[step.key]
  const StepForm = entry.Component
  const isCurrent = viewIndex === currentIndex
  const isLastStep = viewIndex === steps.length - 1
  const canSave = canSaveWorkOrderStep(profile?.user.role, step.key)
  const teklifBlocked = step.key === 'teklif' && !order.approvedQuoteId
  const formId = `work-order-step-${step.key}`

  const saveLabel = saveMutation.isPending
    ? 'Kaydediliyor...'
    : step.status === 'tamamlandi'
      ? 'Kaydet'
      : isLastStep
        ? 'Kaydet ve tamamla'
        : 'Kaydet ve devam'

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Süreç
        </h2>
        <p className="mono text-xs text-muted-foreground">
          {viewIndex + 1} / {steps.length}
        </p>
      </div>

      <ProcessRail
        steps={steps.map((item) => item.key)}
        currentStep={allDone ? null : steps[currentIndex]?.key}
        completedSteps={completedSteps}
        activeStep={step.key}
        selectableSteps={selectableSteps}
        onSelectStep={(selected) => {
          const index = steps.findIndex((item) => item.key === selected)
          if (index >= 0) goTo(index)
        }}
        className="mb-5"
      />

      <div className="mb-4">
        <h3 className="font-semibold">{PROCESS_STEP_LABELS[step.key]}</h3>
        <p className="text-sm text-muted-foreground">{entry.hint}</p>
        {step.savedAt ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {step.savedBy} ·{' '}
            <span className="mono">{formatDateTimeTr(step.savedAt)}</span>
          </p>
        ) : null}
      </div>

      <StepForm
        key={step.key}
        formId={formId}
        order={order}
        step={step}
        readOnly={!canSave}
        onSave={(payload) => saveMutation.mutate({ key: step.key, payload })}
        onDirtyChange={setDirty}
      />

      {!canSave ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-3.5" aria-hidden="true" />
          Bu adımı yalnızca yetkili rol kaydedebilir.
        </p>
      ) : null}

      <div className="mt-4">
        <FormError error={saveMutation.error} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={viewIndex === 0}
          onClick={() => goTo(Math.max(viewIndex - 1, 0))}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Geri
        </Button>

        {!isCurrent ? (
          <Button
            type="button"
            variant="outline"
            disabled={dirty}
            onClick={() => goTo(Math.min(viewIndex + 1, currentIndex))}
          >
            İleri
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        ) : null}

        {canSave ? (
          <Button
            type="submit"
            form={formId}
            disabled={saveMutation.isPending || teklifBlocked}
          >
            {saveLabel}
          </Button>
        ) : null}

        {dirty ? (
          <p className="text-sm text-muted-foreground">
            Kaydedilmemiş değişiklik var — sonraki adıma geçilemez.
          </p>
        ) : null}
      </div>
    </section>
  )
}
