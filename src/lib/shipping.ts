import type { ShipmentStatus } from '@/types/shipping.types'

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  hazirlaniyor: 'Hazırlanıyor',
  yolda: 'Yolda',
  teslim: 'Teslim',
}

export const SHIPMENT_STATUS_TONE: Record<
  ShipmentStatus,
  'wait' | 'run' | 'ship' | 'ok'
> = {
  hazirlaniyor: 'wait',
  yolda: 'ship',
  teslim: 'ok',
}

export const NEXT_SHIPMENT_ACTION_LABELS: Partial<
  Record<ShipmentStatus, string>
> = {
  hazirlaniyor: 'Yola çıkar',
  yolda: 'Teslim edildi',
}

const FLOW: ShipmentStatus[] = ['hazirlaniyor', 'yolda', 'teslim']

export function nextShipmentStatus(
  status: ShipmentStatus,
): ShipmentStatus | null {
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

export function isOverdue(dueDate: string, status: ShipmentStatus): boolean {
  if (status === 'teslim') return false
  const due = new Date(dueDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  return due < today
}
