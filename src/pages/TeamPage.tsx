import { InviteMemberDialog } from '@/components/team/InviteMemberDialog'
import { FormError } from '@/components/FormError'
import { Dialog } from '@/components/ui/dialog'
import { RoleEditorDialog } from '@/components/team/RoleEditorDialog'
import { RolePicker } from '@/components/team/RolePicker'
import {
  roleAssignment,
  rolesQueryKey,
  rolesService,
  type CustomRole,
} from '@/services/roles.service'
import type { User } from '@/types/auth.types'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/ui/status-chip'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_LABELS, type MemberRole } from '@/lib/process'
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
  const [inviteMember, setInviteMember] = useState<User | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [roleEditor, setRoleEditor] = useState<CustomRole | 'new' | null>(null)
  const [assignment, setAssignment] = useState<{
    user: User
    roleId: string
  } | null>(null)
  const catalogQuery = useQuery({
    queryKey: rolesQueryKey,
    queryFn: rolesService.list,
  })
  const catalog = catalogQuery.data
  const [passwordMember, setPasswordMember] = useState<{
    id: string
    name: string
  } | null>(null)

  const organization = profile?.organization
  const availableRoles = organization?.availableRoles ?? []
  const roles = catalog
    ? [
        ...catalog.presets.filter((preset) =>
          availableRoles.some((role) => role === preset.id),
        ),
        ...catalog.roles,
      ]
    : []
  const changeRole = useMutation({
    mutationFn: ({ user, roleId }: { user: User; roleId: string }) =>
      usersService.update(user.id, roleAssignment(roleId)),
    onSuccess: () => {
      setAssignment(null)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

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
            disabled={!catalog || !organization?.processSteps?.length}
          >
            <UserPlus className="mr-1.5 size-4" aria-hidden="true" />
            Üye ekle
          </Button>
        }
      />

      {!organization?.processSteps?.length ? (
        <p className="text-sm text-muted-foreground">
          Üye eklemek için önce{' '}
          <Link to="/ayarlar" className="font-medium text-brand-dark underline">
            Ayarlar
          </Link>
          ’dan en az bir süreç adımı seçin.
        </p>
      ) : null}

      <FormError error={statusMutation.error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Roller</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!catalog}
                onClick={() => setRoleEditor('new')}
              >
                Yeni rol oluştur
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <QueryState
              query={catalogQuery}
              skeleton={<Skeleton className="h-24 w-full" />}
            >
              {(data) => (
                <div className="space-y-3">
                  {[
                    {
                      label: 'Hazır roller',
                      items: data.presets,
                      editable: false,
                    },
                    { label: 'Özel roller', items: data.roles, editable: true },
                  ].map(({ label, items, editable }) => (
                    <section key={label}>
                      <h3 className="mb-2 text-sm font-medium">{label}</h3>
                      {items.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Henüz özel rol yok.
                        </p>
                      ) : null}
                      <ul className="space-y-2">
                        {items.map((role) => (
                          <li
                            key={role.id}
                            className="flex items-center justify-between gap-2 rounded-lg border p-3"
                          >
                            <div>
                              <p className="font-medium">{role.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {role.permissions.length} yetki
                              </p>
                            </div>
                            {editable ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const custom = data.roles.find(
                                    ({ id }) => id === role.id,
                                  )
                                  if (custom) setRoleEditor(custom)
                                }}
                              >
                                Düzenle
                              </Button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </QueryState>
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
                      (user.role === 'custom' && Boolean(user.roleName)) ||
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
                              {user.email || user.phone}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">
                                {user.roleName ?? ROLE_LABELS[user.role]}
                              </Badge>
                              <StatusChip
                                tone={
                                  user.status === 'active' &&
                                  !user.invitationPending
                                    ? 'ok'
                                    : 'wait'
                                }
                              >
                                {user.status === 'disabled'
                                  ? 'Pasif'
                                  : user.invitationPending
                                    ? 'Davet bekliyor'
                                    : 'Aktif'}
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
                              disabled={!roles.length}
                              onClick={() => {
                                changeRole.reset()
                                const current = user.roleId ?? user.role
                                setAssignment({
                                  user,
                                  roleId: roles.some(({ id }) => id === current)
                                    ? current
                                    : '',
                                })
                              }}
                            >
                              Rolü değiştir
                            </Button>
                            {user.invitationPending ? (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={user.status === 'disabled'}
                                onClick={() => setInviteMember(user)}
                              >
                                Davet et
                              </Button>
                            ) : (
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
                            )}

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

      {inviteMember && (
        <InviteMemberDialog
          member={inviteMember}
          onClose={() => setInviteMember(null)}
        />
      )}
      <SetMemberPasswordDialog
        member={passwordMember}
        onOpenChange={(open) => {
          if (!open) setPasswordMember(null)
        }}
      />

      {catalog ? (
        <AddMemberDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          catalog={catalog}
          roles={roles}
          onCreated={setInviteMember}
        />
      ) : null}
      {catalog && roleEditor ? (
        <RoleEditorDialog
          catalog={catalog}
          role={roleEditor === 'new' ? undefined : roleEditor}
          onClose={() => setRoleEditor(null)}
        />
      ) : null}
      {catalog && assignment ? (
        <Dialog
          open
          title="Üye rolünü değiştir"
          description={assignment.user.name}
          onOpenChange={(open) => {
            if (!open && !changeRole.isPending) setAssignment(null)
          }}
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              if (assignment.roleId) changeRole.mutate(assignment)
            }}
          >
            <RolePicker
              catalog={catalog}
              roles={roles}
              value={assignment.roleId}
              onChange={(roleId) => setAssignment({ ...assignment, roleId })}
            />
            <FormError error={changeRole.error} />
            <Button
              type="submit"
              disabled={!assignment.roleId || changeRole.isPending}
            >
              {changeRole.isPending ? 'Kaydediliyor…' : 'Rolü kaydet'}
            </Button>
          </form>
        </Dialog>
      ) : null}
    </div>
  )
}
