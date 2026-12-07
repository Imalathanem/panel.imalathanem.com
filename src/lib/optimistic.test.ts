import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  newTempId,
  prependOptimistic,
  replaceOptimistic,
  rollbackOptimistic,
} from '@/lib/optimistic'
import type { Paginated } from '@/types/auth.types'

interface Row {
  id: string
  name: string
}

const LIST_KEY = ['rows', 'list'] as const

function makePage(items: Row[], total = items.length): Paginated<Row> {
  return { items, total, page: 1, pageSize: 25 }
}

describe('optimistik liste guncellemeleri', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
  })

  it('yeni kaydi sayfalama zarfinin basina ekler', async () => {
    const key = [...LIST_KEY, { page: 1 }]
    queryClient.setQueryData(key, makePage([{ id: 'a', name: 'A' }], 1))

    await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })

    const page = queryClient.getQueryData<Paginated<Row>>(key)
    expect(page?.items.map((row) => row.id)).toEqual(['temp-1', 'a'])
    // Toplam da artmali; sayfalama gostergesi yaniltmasin.
    expect(page?.total).toBe(2)
  })

  it('acik olan tum liste sorgularini gunceller', async () => {
    const first = [...LIST_KEY, { page: 1 }]
    const second = [...LIST_KEY, { page: 1, tone: 'alacakli' }]
    queryClient.setQueryData(first, makePage([]))
    queryClient.setQueryData(second, makePage([]))

    await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })

    expect(queryClient.getQueryData<Paginated<Row>>(first)?.items).toHaveLength(1)
    expect(
      queryClient.getQueryData<Paginated<Row>>(second)?.items,
    ).toHaveLength(1)
  })

  it('hic veri yokken patlamaz', async () => {
    const context = await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })

    expect(context.tempId).toBe('temp-1')
  })

  it('hata durumunda onceki zarfi geri yukler', async () => {
    const key = [...LIST_KEY, { page: 1 }]
    const original = makePage([{ id: 'a', name: 'A' }], 1)
    queryClient.setQueryData(key, original)

    const context = await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })
    rollbackOptimistic(queryClient, context)

    expect(queryClient.getQueryData<Paginated<Row>>(key)).toEqual(original)
  })

  it('gecici kaydi sunucudan donen kayitla degistirir', async () => {
    const key = [...LIST_KEY, { page: 1 }]
    queryClient.setQueryData(key, makePage([{ id: 'a', name: 'A' }], 1))

    const context = await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })

    replaceOptimistic<Row>(queryClient, LIST_KEY, context.tempId, {
      id: 'gercek',
      name: 'Yeni',
    })

    const page = queryClient.getQueryData<Paginated<Row>>(key)
    expect(page?.items.map((row) => row.id)).toEqual(['gercek', 'a'])
    expect(page?.total).toBe(2)
  })

  it('ayni onek altinda duz dizi tutan sorgu mutasyonu dusurmez', async () => {
    // Regresyon: DashboardPage gibi ekranlar bir zamanlar page.items dondurup
    // onbellege dizi yaziyordu; yayma operatoru "items is not iterable" ile
    // patlayip is emri olusturmayi tamamen engelliyordu.
    const arrayKey = [...LIST_KEY, { limit: 5 }]
    const pageKey = [...LIST_KEY, { page: 1 }]
    queryClient.setQueryData(arrayKey, [{ id: 'a', name: 'A' }])
    queryClient.setQueryData(pageKey, makePage([{ id: 'a', name: 'A' }], 1))

    const context = await prependOptimistic<Row>(queryClient, LIST_KEY, {
      id: 'temp-1',
      name: 'Yeni',
    })

    // Dizi tutan sorgu atlanir, zarf tutan sorgu yine de guncellenir.
    expect(queryClient.getQueryData(arrayKey)).toEqual([{ id: 'a', name: 'A' }])
    expect(
      queryClient.getQueryData<Paginated<Row>>(pageKey)?.items.map((r) => r.id),
    ).toEqual(['temp-1', 'a'])

    expect(() =>
      replaceOptimistic<Row>(queryClient, LIST_KEY, context.tempId, {
        id: 'gercek',
        name: 'Yeni',
      }),
    ).not.toThrow()
  })

  it('gecici kimlik her cagrida farkli', () => {
    expect(newTempId()).not.toBe(newTempId())
    expect(newTempId().startsWith('temp-')).toBe(true)
  })
})
