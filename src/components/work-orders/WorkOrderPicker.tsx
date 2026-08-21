import { useQuery } from '@tanstack/react-query'
import { ChevronDown, Search, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useOnClickOutside } from '@/hooks/useOnClickOutside'
import { WORK_ORDER_STATUS_LABELS } from '@/lib/work-order'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

export interface PickedWorkOrder {
  id: string
  code: string
}

interface WorkOrderPickerProps {
  id?: string
  label?: string
  value: PickedWorkOrder | null
  onChange: (workOrder: PickedWorkOrder | null) => void
  error?: string
}

/**
 * İş emri seçici. Serbest metin kod yerine gerçek referans üretir;
 * üretim ve sevkiyat modülleri bunun üzerinden iş emrine bağlanır.
 */
export function WorkOrderPicker({
  id = 'work-order-picker',
  label = 'İş emri (opsiyonel)',
  value,
  onChange,
  error,
}: WorkOrderPickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedSearch = useDebouncedValue(search, 250)

  const close = useCallback(() => setOpen(false), [])
  useOnClickOutside(containerRef, close, open)

  const listQuery = useQuery({
    queryKey: ['work-orders', 'picker', debouncedSearch],
    queryFn: async () => {
      const page = await workOrdersService.list({
        search: debouncedSearch || undefined,
        sort: 'yeni',
        limit: 8,
      })
      return page.items
    },
    enabled: open,
  })

  const select = (order: WorkOrder) => {
    onChange({ id: order.id, code: order.code })
    setSearch('')
    close()
  }

  return (
    <div className="flex flex-col gap-2" ref={containerRef}>
      <Label htmlFor={id}>{label}</Label>

      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-input px-3 py-1.5">
          <span className="mono truncate text-sm font-medium">{value.code}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="İş emri seçimini temizle"
            onClick={() => onChange(null)}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={id}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder="Kod, müşteri veya ürün ara…"
            className="pl-9"
            autoComplete="off"
            aria-expanded={open}
          />
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      )}

      {open && !value ? (
        <div className="rounded-md border border-border bg-card p-1 shadow-sm">
          {listQuery.isPending ? (
            <div className="space-y-1 p-1">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (listQuery.data?.length ?? 0) === 0 ? (
            <p className="px-2 py-2 text-sm text-muted-foreground">
              Eşleşen iş emri yok.
            </p>
          ) : (
            <ul className="max-h-56 overflow-y-auto">
              {listQuery.data?.map((order) => (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => select(order)}
                    className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                  >
                    <span className="mono shrink-0 font-semibold">
                      {order.code}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {order.customerName} · {WORK_ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
