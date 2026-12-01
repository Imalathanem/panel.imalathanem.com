import { Link } from 'react-router-dom'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatMoney } from '@/lib/accounts'
import type { CustomerBalanceRow } from '@/types/report.types'

export function TopDebtorsTable({ rows }: { rows: CustomerBalanceRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Açık alacak yok.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cari</TableHead>
            <TableHead className="text-right">Bakiye</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link
                  to={`/cari/${row.id}`}
                  className="text-brand-dark hover:underline"
                >
                  {row.name}
                </Link>
                <span className="mono ml-2 text-xs text-muted-foreground">
                  {row.code}
                </span>
              </TableCell>
              <TableCell className="mono text-right font-semibold">
                {formatMoney(row.balance, row.currency)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
