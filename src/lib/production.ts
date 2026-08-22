import type {
  ProductionStatus,
  ProductionUnit,
} from '@/types/production.types'

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  kuyrukta: 'Kuyrukta',
  uretimde: 'Üretimde',
  kalite: 'Kalite',
  tamamlandi: 'Tamamlandı',
}

export const PRODUCTION_STATUS_TONE: Record<
  ProductionStatus,
  'wait' | 'run' | 'ship' | 'ok'
> = {
  kuyrukta: 'wait',
  uretimde: 'run',
  kalite: 'ship',
  tamamlandi: 'ok',
}

export const PRODUCTION_UNIT_LABELS: Record<ProductionUnit, string> = {
  adet: 'adet',
  kg: 'kg',
  metre: 'metre',
  metrekare: 'm²',
  takim: 'takım',
}

export const NEXT_PRODUCTION_ACTION_LABELS: Partial<
  Record<ProductionStatus, string>
> = {
  kuyrukta: 'Üretime al',
  uretimde: 'Kaliteye gönder',
  kalite: 'Tamamla',
}

const FLOW: ProductionStatus[] = [
  'kuyrukta',
  'uretimde',
  'kalite',
  'tamamlandi',
]

export function nextProductionStatus(
  status: ProductionStatus,
): ProductionStatus | null {
  const index = FLOW.indexOf(status)
  if (index < 0 || index >= FLOW.length - 1) return null
  return FLOW[index + 1] ?? null
}

export function formatDateTr(iso: string): string {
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

export function isOverdue(dueDate: string, status: ProductionStatus): boolean {
  if (status === 'tamamlandi') return false
  const due = new Date(dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  return due < today
}
