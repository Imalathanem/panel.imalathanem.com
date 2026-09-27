import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { AddMemberDialog } from '@/components/team/AddMemberDialog'
import { SetMemberPasswordDialog } from '@/components/team/SetMemberPasswordDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import {
  PROCESS_STEP_LABELS,
  PROCESS_STEPS,
  ROLE_LABELS,
  STEP_TO_ROLES,
  type MemberRole,
} from '@/lib/process'
import { usersService } from '@/services/users.service'

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
}

export function TeamPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [passwordMember, setPasswordMember] = useState<{
    id: string
    name: string
  } | null>(null)

  const organization = profile?.organization
  const availableRoles = organization?.availableRoles ?? []
  const processSteps = organization?.processSteps ?? []

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: usersService.list,
  })

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: 'active' | 'disabled'
    }) => usersService.update(id, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ekip"
        description="Roller ve üyeler"
        actions={
          <Button
            type="button"
            onClick={() => setDialogOpen(true)}
            disabled={availableRoles.length === 0}
          >
            <UserPlus className="mr-1.5 size-4" aria-hidden="true" />
            Üye ekle
          </Button>
        }
      />

      {availableRoles.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Üye eklemek için önce{' '}
          <Link to="/ayarlar" className="font-medium text-brand-dark underline">
            Ayarlar
          </Link>
          ’dan en az bir süreç adımı seçin.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Süreç ve roller</CardTitle>
            <CardDescription>
              Seçtiğiniz adımlara göre açılabilecek roller.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {PROCESS_STEPS.map((step) => {
              const enabled = processSteps.includes(step)
              const roles = STEP_TO_ROLES[step]

              return (
                <div
                  key={step}
                  className={`rounded-lg border p-3 ${enabled ? '' : 'opacity-40'}`}
                >
                  <p className="font-medium">{PROCESS_STEP_LABELS[step]}</p>
                  <p className="text-sm text-muted-foreground">
                    {enabled
                      ? `Rol: ${roles.map((role) => ROLE_LABELS[role]).join(', ')}`
                      : 'Seçili değil'}
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Üyeler</CardTitle>
          </CardHeader>
          <CardContent>
            <QueryState
              query={usersQuery}
              skeleton={
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-16 w-full" />
                  ))}
                </div>
              }
              isEmpty={(data) => data.length === 0}
              empty={
                <p className="text-sm text-muted-foreground">Henüz üye yok.</p>
              }
            >
              {(users) => (
                <ul className="space-y-3">
                  {users.map((user) => {
                    const roleStillValid =
                      user.role === 'owner' ||
                      availableRoles.includes(user.role as MemberRole)

                    return (
                      <li
                        key={user.id}
                        className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-brand-dark"
                            aria-hidden="true"
                          >
                            {initials(user.name)}
                          </span>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {user.email}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">
                                {ROLE_LABELS[user.role]}
                              </Badge>
                              <StatusChip
                                tone={user.status === 'active' ? 'ok' : 'wait'}
                              >
                                {user.status === 'active' ? 'Aktif' : 'Pasif'}
                              </StatusChip>
                            </div>
                            {!roleStillValid ? (
                              <p className="mt-1 text-xs text-destructive">
                                Rol artık seçili süreç adımlarıyla uyumlu değil
                              </p>
                            ) : null}
                          </div>
                        </div>
                        {user.role !== 'owner' ? (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setPasswordMember({
                                  id: user.id,
                                  name: user.name,
                                })
                              }
                            >
                              Şifre ver
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({
                                  id: user.id,
                                  status:
                                    user.status === 'active'
                                      ? 'disabled'
                                      : 'active',
                                })
                              }
                            >
                              {user.status === 'active'
                                ? 'Devre dışı bırak'
                                : 'Aktifleştir'}
                            </Button>
                          </div>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
            </QueryState>
          </CardContent>
        </Card>
      </div>

      <SetMemberPasswordDialog
        member={passwordMember}
        onOpenChange={(open) => {
          if (!open) setPasswordMember(null)
        }}
      />

      <AddMemberDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        availableRoles={availableRoles}
      />
    </div>
  )
}
