import type { QueryClient, QueryKey } from '@tanstack/react-query'
import type { Paginated } from '@/types/auth.types'

export interface OptimisticContext<T> {
  previous: [QueryKey, Paginated<T> | undefined][]
  tempId: string
}

/** Optimistik kayitlar bu onekle isaretlenir; sunucu yaniti gelince degistirilir. */
export function newTempId(): string {
  return `temp-${crypto.randomUUID().slice(0, 8)}`
}

/**
 * Yeni kaydi acik olan tum liste sorgularinin basina ekler.
 *
 * Listeler sayfalama zarfi ({ items, total, ... }) donduruyor; bu yuzden
 * dizi gibi yayilamazlar. Bes diyalog ayni islemi kopyaladigi icin
 * mantik burada tek yerde durur.
 */
export async function prependOptimistic<T extends { id: string }>(
  queryClient: QueryClient,
  listKey: readonly unknown[],
  optimistic: T,
): Promise<OptimisticContext<T>> {
  await queryClient.cancelQueries({ queryKey: listKey })

  const previous = queryClient.getQueriesData<Paginated<T>>({
    queryKey: listKey,
  })

  for (const [key, page] of previous) {
    // Ayni onek altinda zarf yerine duz dizi tutan bir sorgu varsa atlanir:
    // yayma operatoru undefined uzerinde patlar ve mutasyonu bastan dusurur.
    if (!page || !Array.isArray(page.items)) continue

    queryClient.setQueryData<Paginated<T>>(key, {
      ...page,
      items: [optimistic, ...page.items],
      total: page.total + 1,
    })
  }

  return { previous, tempId: optimistic.id }
}

export function rollbackOptimistic<T>(
  queryClient: QueryClient,
  context: OptimisticContext<T> | undefined,
): void {
  if (!context) return

  for (const [key, page] of context.previous) {
    queryClient.setQueryData(key, page)
  }
}

/** Gecici kaydi sunucudan donen gercek kayitla degistirir. */
export function replaceOptimistic<T extends { id: string }>(
  queryClient: QueryClient,
  listKey: readonly unknown[],
  tempId: string,
  created: T,
): void {
  const pages = queryClient.getQueriesData<Paginated<T>>({ queryKey: listKey })

  for (const [key, page] of pages) {
    if (!page || !Array.isArray(page.items)) continue

    queryClient.setQueryData<Paginated<T>>(key, {
      ...page,
      items: page.items.map((item) => (item.id === tempId ? created : item)),
    })
  }
}
