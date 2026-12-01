import { Link } from 'react-router-dom'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { STOCK_UNIT_LABELS } from '@/lib/stock'
import { formatQuantity } from '@/lib/work-order'
import type { CriticalStockRow } from '@/types/report.types'
import type { StockUnit } from '@/types/stock.types'

export function CriticalStockTable({ rows }: { rows: CriticalStockRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Kritik seviyede stok yok.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Malzeme</TableHead>
            <TableHead className="text-right">Mevcut</TableHead>
            <TableHead className="text-right">Kritik</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link
                  to={`/stok/${row.id}`}
                  className="text-brand-dark hover:underline"
                >
                  {row.name}
                </Link>
                <span className="mono ml-2 text-xs text-muted-foreground">
                  {row.code}
                </span>
              </TableCell>
              <TableCell className="mono text-right font-semibold text-destructive">
                {formatQuantity(row.quantity)}{' '}
                {STOCK_UNIT_LABELS[row.unit as StockUnit] ?? row.unit}
              </TableCell>
              <TableCell className="mono text-right text-muted-foreground">
                {formatQuantity(row.minLevel)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
