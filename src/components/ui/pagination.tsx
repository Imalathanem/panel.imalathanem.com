import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

/** Tek sayfaya sığan listelerde hiç görünmez. */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  if (pageCount <= 1) {
    return null
  }

  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3"
      aria-label="Sayfalama"
    >
      <p className="text-sm text-muted-foreground">
        <span className="mono">
          {first}–{last}
        </span>{' '}
        / <span className="mono">{total}</span> kayıt
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
          Önceki
        </Button>
        <span className="mono text-sm text-muted-foreground">
          {page} / {pageCount}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Sonraki
          <ChevronRight className="ml-1 size-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}
