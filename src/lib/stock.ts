import type { StockItem, StockTone, StockUnit } from '@/types/stock.types'

export const STOCK_UNIT_LABELS: Record<StockUnit, string> = {
  adet: 'adet',
  kg: 'kg',
  metre: 'metre',
  metrekare: 'm²',
  takim: 'takım',
}

export const STOCK_TONE_LABELS: Record<StockTone, string> = {
  yeterli: 'Yeterli',
  kritik: 'Kritik',
  tukendi: 'Tükendi',
}

export function stockTone(item: Pick<StockItem, 'quantity' | 'minLevel'>): StockTone {
  if (item.quantity <= 0) return 'tukendi'
  if (item.quantity <= item.minLevel) return 'kritik'
  return 'yeterli'
}

export function stockToneToChip(
  tone: StockTone,
): 'wait' | 'run' | 'ship' | 'ok' {
  if (tone === 'yeterli') return 'ok'
  if (tone === 'kritik') return 'run'
  return 'wait'
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat('tr-TR').format(value)
}

export function formatDateTimeTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}
