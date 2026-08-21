import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { formatDateTimeTr } from '@/lib/accounts'
import { AUDIT_ACTION_LABELS } from '@/lib/audit'
import { canManageTeam } from '@/lib/permissions'
import { ROLE_LABELS } from '@/lib/process'
import { auditService } from '@/services/audit.service'
import type { AuditEntity } from '@/types/audit.types'

interface EntityAuditTrailProps {
  entity: AuditEntity
  entityId: string
}

/**
 * Tek bir kaydin denetim gecmisi. /audit yalnizca sahibe acik oldugu icin
 * diger roller icin hic sorgu atilmaz ve bolum gorunmez.
 */
export function EntityAuditTrail({ entity, entityId }: EntityAuditTrailProps) {
  const { profile } = useAuth()
  const canSee = canManageTeam(profile?.user.role)

  const trailQuery = useQuery({
    queryKey: ['audit', 'entity', entity, entityId],
    queryFn: () => auditService.list({ entity, entityId, pageSize: 10 }),
    enabled: canSee,
  })

  if (!canSee) {
    return null
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Denetim geçmişi
        </h2>
        <Link
          to="/denetim"
          className="text-sm font-medium text-brand-dark hover:underline"
        >
          Tümü →
        </Link>
      </div>

      {trailQuery.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : trailQuery.isError ? (
        <p className="text-sm text-muted-foreground">
          Denetim geçmişi yüklenemedi.
        </p>
      ) : trailQuery.data.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz kayıt yok.</p>
      ) : (
        <ul className="space-y-3">
          {trailQuery.data.items.map((entry) => (
            <li
              key={entry.id}
              className="border-b border-border/60 pb-3 last:border-0 last:pb-0"
            >
              <p className="text-sm">
                <span className="font-medium">
                  {AUDIT_ACTION_LABELS[entry.action]}
                </span>
                {' — '}
                {entry.summary}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {entry.actorName} · {ROLE_LABELS[entry.actorRole]} ·{' '}
                <span className="mono">{formatDateTimeTr(entry.at)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
