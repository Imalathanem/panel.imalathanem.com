import type {
  AdjustStockInput,
  CreateStockInput,
  StockItem,
  StockListParams,
  StockStats,
} from '@/types/stock.types'
import { formatQuantity, stockTone } from '@/lib/stock'
import { SEED_STOCK } from './stock.seed'

let items: StockItem[] = structuredClone(SEED_STOCK)

function parseCodeSuffix(code: string): number {
  const match = /SK-(\d+)$/.exec(code)
  return match ? Number(match[1]) : 0
}

function nextCode(): string {
  const max = items.reduce(
    (acc, item) => Math.max(acc, parseCodeSuffix(item.code)),
    0,
  )
  return `SK-${String(max + 1).padStart(4, '0')}`
}

export const stockStore = {
  list(params: StockListParams = {}): StockItem[] {
    const search = params.search?.trim().toLocaleLowerCase('tr-TR') ?? ''
    const tone = params.tone ?? 'hepsi'

    let result = items.filter((item) => {
      if (tone !== 'hepsi' && stockTone(item) !== tone) return false
      if (!search) return true
      const haystack =
        `${item.code} ${item.name} ${item.sku} ${item.location}`.toLocaleLowerCase(
          'tr-TR',
        )
      return haystack.includes(search)
    })

    const sort = params.sort ?? 'yeni'
    if (sort === 'ad') {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name, 'tr-TR'),
      )
    } else if (sort === 'miktar') {
      result = [...result].sort((a, b) => a.quantity - b.quantity)
    } else {
      result = [...result].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
    }

    if (params.limit !== undefined) result = result.slice(0, params.limit)
    return structuredClone(result)
  },

  getById(id: string): StockItem | null {
    const found = items.find((item) => item.id === id)
    return found ? structuredClone(found) : null
  },

  getStats(): StockStats {
    return {
      total: items.length,
      critical: items.filter((i) => stockTone(i) === 'kritik').length,
      empty: items.filter((i) => stockTone(i) === 'tukendi').length,
    }
  },

  create(payload: CreateStockInput): StockItem {
    const now = new Date().toISOString()
    const created: StockItem = {
      id: `st-${crypto.randomUUID().slice(0, 8)}`,
      code: nextCode(),
      name: payload.name,
      sku: payload.sku,
      quantity: payload.quantity,
      unit: payload.unit,
      minLevel: payload.minLevel,
      location: payload.location,
      createdAt: now,
      updatedAt: now,
      note: payload.note ?? null,
      movements: [
        {
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'created',
          quantity: payload.quantity,
          message: 'Stok kartı açıldı',
        },
      ],
    }
    items = [created, ...items]
    return structuredClone(created)
  },

  adjust(id: string, payload: AdjustStockInput): StockItem {
    const index = items.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Stok kartı bulunamadı')

    const current = items[index]!
    const delta =
      payload.type === 'giris' ? payload.quantity : -payload.quantity
    const nextQty = current.quantity + delta
    if (nextQty < 0) throw new Error('Stok eksiye düşemez')

    const now = new Date().toISOString()
    const label = payload.type === 'giris' ? 'Giriş' : 'Çıkış'
    const updated: StockItem = {
      ...current,
      quantity: nextQty,
      updatedAt: now,
      movements: [
        {
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: payload.type,
          quantity: payload.quantity,
          message: `${label}: ${formatQuantity(payload.quantity)}${
            payload.note ? ` — ${payload.note}` : ''
          }`,
        },
        ...current.movements,
      ],
    }

    items = [...items.slice(0, index), updated, ...items.slice(index + 1)]
    return structuredClone(updated)
  },
}
