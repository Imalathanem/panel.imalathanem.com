import type { ProcessStep } from '@/lib/process'
import type { WorkOrderStatus, WorkOrderUnit } from '@/types/work-order.types'

export const WORK_ORDER_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  bekliyor: 'Bekliyor',
  uretimde: 'Üretimde',
  sevkiyatta: 'Sevkiyatta',
  tamamlandi: 'Tamamlandı',
}

export const STATUS_TONE: Record<
  WorkOrderStatus,
  'wait' | 'run' | 'ship' | 'ok'
> = {
  bekliyor: 'wait',
  uretimde: 'run',
  sevkiyatta: 'ship',
  tamamlandi: 'ok',
}

/**
 * Teklif tutarı kuruş dahil yazılır. Cari bakiyesindeki gibi yuvarlamak
 * teklifte yanıltıcı olur: 18.750,50 TL'yi 18.751 TL göstermek fiyatı değiştirir.
 */
export function formatQuoteAmountTr(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export const WORK_ORDER_UNIT_LABELS: Record<WorkOrderUnit, string> = {
  adet: 'adet',
  kg: 'kg',
  metre: 'metre',
  metrekare: 'm²',
  takim: 'takım',
}

export const NEXT_STATUS_ACTION_LABELS: Partial<
  Record<WorkOrderStatus, string>
> = {
  bekliyor: 'Üretime gönder',
  uretimde: 'Sevkiyatı başlat',
  sevkiyatta: 'Tamamla',
}

const STATUS_FLOW: WorkOrderStatus[] = [
  'bekliyor',
  'uretimde',
  'sevkiyatta',
  'tamamlandi',
]

export function nextStatus(status: WorkOrderStatus): WorkOrderStatus | null {
  const index = STATUS_FLOW.indexOf(status)
  if (index < 0 || index >= STATUS_FLOW.length - 1) return null
  return STATUS_FLOW[index + 1] ?? null
}

/** Termin acilista girilmemis olabilir; bos tarih cizgi olarak gorunur. */
export function formatDateTr(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(iso))
}

export function formatDateTimeTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat('tr-TR').format(value)
}

/**
 * Miktar ve birim iş emri açıldıktan sonra girilir; henüz girilmemişse
 * listede sayı yerine çizgi görünür.
 */
export function formatQuantityWithUnit(
  quantity: number | null,
  unit: WorkOrderUnit | null,
): string {
  if (quantity === null) return '—'
  return unit
    ? `${formatQuantity(quantity)} ${WORK_ORDER_UNIT_LABELS[unit]}`
    : formatQuantity(quantity)
}

export function isOverdue(
  dueDate: string | null,
  status: WorkOrderStatus,
): boolean {
  // Termin girilmemisse gecikme de yok.
  if (!dueDate) return false
  if (status === 'tamamlandi') return false
  const due = new Date(dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  return due < today
}

/** "3 gün gecikti", "Bugün", "2 gün kaldı"; takvim günü üzerinden. */
export function describeDue(dueDate: string, now = new Date()): string {
  const msPerDay = 1000 * 60 * 60 * 24
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const days = Math.round((due.getTime() - today.getTime()) / msPerDay)

  if (days < 0) return `${-days} gün gecikti`
  if (days === 0) return 'Bugün'
  if (days === 1) return 'Yarın'
  return `${days} gün kaldı`
}

export interface StepPosition {
  currentStep: ProcessStep | null
  completedSteps: ProcessStep[]
}

/**
 * Seed org'un processSteps'ini bilmez; timeline konumu render anında türetilir.
 * bekliyor → ilk adım; tamamlandi → hepsi tamam; aksi halde progress oranına göre.
 */
export function deriveStepPosition(
  steps: ProcessStep[],
  status: WorkOrderStatus,
  progress: number,
): StepPosition {
  if (steps.length === 0) {
    return { currentStep: null, completedSteps: [] }
  }

  if (status === 'tamamlandi') {
    return { currentStep: null, completedSteps: [...steps] }
  }

  if (status === 'bekliyor') {
    return { currentStep: steps[0] ?? null, completedSteps: [] }
  }

  const ratio = Math.min(Math.max(progress, 0), 100) / 100
  const index = Math.min(Math.floor(ratio * steps.length), steps.length - 1)

  return {
    currentStep: steps[index] ?? null,
    completedSteps: steps.slice(0, index),
  }
}
