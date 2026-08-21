import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/lib/api'

interface QueryStateProps<TData> {
  query: UseQueryResult<TData>
  skeleton: ReactNode
  isEmpty?: (data: TData) => boolean
  empty?: ReactNode
  children: (data: TData) => ReactNode
}

/** Her ekranda yükleniyor / hata / boş üçlüsünü aynı biçimde tutar. */
export function QueryState<TData>({
  query,
  skeleton,
  isEmpty,
  empty,
  children,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    return <>{skeleton}</>
  }

  if (query.isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
        <p className="text-sm text-destructive">
          {getApiErrorMessage(query.error)}
        </p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          Tekrar dene
        </Button>
      </div>
    )
  }

  if (empty && isEmpty?.(query.data)) {
    return <>{empty}</>
  }

  return <>{children(query.data)}</>
}
