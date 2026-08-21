import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { EmptyState } from '@/components/ui/empty-state'
import { Label } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTimeTr } from '@/lib/accounts'
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TONE,
  AUDIT_ENTITY_LABELS,
  auditEntityPath,
} from '@/lib/audit'
import { ROLE_LABELS } from '@/lib/process'
import { auditService } from '@/services/audit.service'
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  type AuditAction,
  type AuditEntity,
} from '@/types/audit.types'

type EntityFilter = AuditEntity | 'hepsi'
type ActionFilter = AuditAction | 'hepsi'

export function AuditPage() {
  const [entity, setEntity] = useState<EntityFilter>('hepsi')
  const [action, setAction] = useState<ActionFilter>('hepsi')
  const [page, setPage] = useState(1)

  // Filtre degisince listenin ortasinda kalmamak icin basa don.
  const filterKey = `${entity}|${action}`
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
  }

  const params = useMemo(
    () => ({
      entity: entity === 'hepsi' ? undefined : entity,
      action: action === 'hepsi' ? undefined : action,
      page,
      pageSize: 25,
    }),
    [entity, action, page],
  )

  const listQuery = useQuery({
    queryKey: ['audit', 'list', params],
    queryFn: () => auditService.list(params),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Denetim kaydı"
        description="Panelde yapılan her değişiklik; kim, ne zaman, neyi."
      />

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="audit-entity">Kayıt türü</Label>
          <Select
            id="audit-entity"
            value={entity}
            onChange={(event) => setEntity(event.target.value as EntityFilter)}
            className="w-44"
          >
            <option value="hepsi">Hepsi</option>
            {AUDIT_ENTITIES.map((value) => (
              <option key={value} value={value}>
                {AUDIT_ENTITY_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="audit-action">İşlem</Label>
          <Select
            id="audit-action"
            value={action}
            onChange={(event) => setAction(event.target.value as ActionFilter)}
            className="w-44"
          >
            <option value="hepsi">Hepsi</option>
            {AUDIT_ACTIONS.map((value) => (
              <option key={value} value={value}>
                {AUDIT_ACTION_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <QueryState
        query={listQuery}
        skeleton={
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full" />
            ))}
          </div>
        }
        isEmpty={(data) => data.items.length === 0}
        empty={
          <EmptyState
            icon={ScrollText}
            title="Kayıt yok"
            description="Bu filtreye uyan bir işlem bulunamadı."
          />
        }
      >
        {({ items }) => (
          <>
            <div className="hidden overflow-hidden rounded-lg border border-border bg-card sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Zaman</TableHead>
                    <TableHead>Kullanıcı</TableHead>
                    <TableHead>İşlem</TableHead>
                    <TableHead>Özet</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((entry) => {
                    const path = auditEntityPath(entry.entity, entry.entityId)

                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="mono whitespace-nowrap text-muted-foreground">
                          {formatDateTimeTr(entry.at)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.actorName}
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            {ROLE_LABELS[entry.actorRole]}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusChip tone={AUDIT_ACTION_TONE[entry.action]}>
                            {AUDIT_ACTION_LABELS[entry.action]}
                          </StatusChip>
                        </TableCell>
                        <TableCell>
                          {path ? (
                            <Link
                              to={path}
                              className="text-brand-dark hover:underline"
                            >
                              {entry.summary}
                            </Link>
                          ) : (
                            entry.summary
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <ul className="flex flex-col gap-3 sm:hidden">
              {items.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm">{entry.summary}</p>
                    <StatusChip tone={AUDIT_ACTION_TONE[entry.action]}>
                      {AUDIT_ACTION_LABELS[entry.action]}
                    </StatusChip>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {entry.actorName} · {ROLE_LABELS[entry.actorRole]} ·{' '}
                    <span className="mono">{formatDateTimeTr(entry.at)}</span>
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </QueryState>

      {listQuery.data ? (
        <Pagination
          page={listQuery.data.page}
          pageSize={listQuery.data.pageSize}
          total={listQuery.data.total}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  )
}
