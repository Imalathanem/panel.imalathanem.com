import { InviteMemberDialog } from '@/components/team/InviteMemberDialog'
import type { StepMember } from '@/types/work-order.types'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import { canManageTeam, canSaveWorkOrderStep } from '@/lib/permissions'
import type { ProcessStep } from '@/lib/process'
import { cn } from '@/lib/utils'
import { workOrdersService } from '@/services/work-orders.service'
import { StepAddMemberDialog } from './StepAddMemberDialog'

interface StepMemberSelectBase {
  stepKey: ProcessStep
  id: string
  label: string
  disabled?: boolean
  error?: string
  addLabel: string
}

interface StepMemberSelectSingle extends StepMemberSelectBase {
  multiple?: false
  value: string
  onChange: (memberId: string) => void
  fallbackName?: string
}

interface StepMemberSelectMulti extends StepMemberSelectBase {
  multiple: true
  value: string[]
  onChange: (memberIds: string[]) => void
  fallbackNames?: Record<string, string>
}

export type StepMemberSelectProps =
  StepMemberSelectSingle | StepMemberSelectMulti

/**
 * Adım ataması ekipten seçilir; rol sunucuda `:key`'den türediği için
 * bileşen yalnızca adım anahtarını bilir. Formdan yeni üyeyi yalnızca sahip
 * açabilir; diğer roller mevcut ekipten seçer.
 */
export function StepMemberSelect(props: StepMemberSelectProps) {
  const { stepKey, id, label, disabled, error, addLabel } = props
  const [inviteMember, setInviteMember] = useState<StepMember | null>(null)
  const [adding, setAdding] = useState(false)
  const { profile } = useAuth()
  const canAddMember = canManageTeam(profile?.user)

  const membersQuery = useQuery({
    queryKey: ['work-orders', 'step-members', stepKey],
    queryFn: () => workOrdersService.listStepMembers(stepKey),
    enabled:
      profile?.user.role !== 'custom' ||
      canSaveWorkOrderStep(profile.user, stepKey),
  })

  const members = membersQuery.data ?? []
  const selectedIds = props.multiple
    ? props.value
    : props.value
      ? [props.value]
      : []

  const missing = selectedIds.filter(
    (memberId) => !members.some((member) => member.id === memberId),
  )

  const fallbackOf = (memberId: string): string => {
    if (props.multiple)
      return props.fallbackNames?.[memberId] || 'Ekipten çıkmış kişi'
    return props.fallbackName || 'Ekipten çıkmış kişi'
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {canAddMember ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => setAdding(true)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {addLabel}
          </Button>
        ) : null}
      </div>

      {props.multiple ? (
        <div
          id={id}
          role="group"
          className="flex flex-col gap-1.5 rounded-md border border-input p-2"
        >
          {membersQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Yükleniyor...</p>
          ) : null}
          {missing.map((memberId) => (
            <MemberCheck
              key={memberId}
              id={`${id}-${memberId}`}
              name={fallbackOf(memberId)}
              checked
              disabled={disabled}
              onToggle={() =>
                props.onChange(props.value.filter((item) => item !== memberId))
              }
            />
          ))}
          {members.map((member) => {
            const checked = props.value.includes(member.id)
            return (
              <MemberCheck
                key={member.id}
                id={`${id}-${member.id}`}
                name={member.name}
                checked={checked}
                disabled={disabled || membersQuery.isPending}
                onToggle={() =>
                  props.onChange(
                    checked
                      ? props.value.filter((item) => item !== member.id)
                      : [...props.value, member.id],
                  )
                }
              />
            )
          })}
          {!membersQuery.isPending &&
          !membersQuery.isError &&
          members.length === 0 &&
          missing.length === 0 ? (
            <p className="text-[0.8rem] text-muted-foreground">
              {canAddMember
                ? 'Bu adıma atanabilecek ekip üyesi yok. Yukarıdan üye ekleyin.'
                : 'Bu adıma atanabilecek ekip üyesi yok. İşletme sahibinden üye eklemesini isteyin.'}
            </p>
          ) : null}
        </div>
      ) : (
        <Select
          id={id}
          value={props.value}
          disabled={disabled || membersQuery.isPending}
          onChange={(event) => props.onChange(event.target.value)}
        >
          <option value="">
            {membersQuery.isPending ? 'Yükleniyor...' : 'Seçilmedi'}
          </option>
          {missing.map((memberId) => (
            <option key={memberId} value={memberId}>
              {fallbackOf(memberId)}
            </option>
          ))}
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Select>
      )}

      {membersQuery.isError ? (
        <p className="text-[0.8rem] font-medium text-destructive">
          Ekip listesi alınamadı.
        </p>
      ) : null}
      {!props.multiple &&
      !membersQuery.isPending &&
      !membersQuery.isError &&
      members.length === 0 ? (
        <p className="text-[0.8rem] text-muted-foreground">
          Bu adıma atanabilecek ekip üyesi yok. Yukarıdan üye ekleyin.
        </p>
      ) : null}
      {error ? (
        <p className="text-[0.8rem] font-medium text-destructive">{error}</p>
      ) : null}

      {canAddMember ? (
        <StepAddMemberDialog
          open={adding}
          onOpenChange={setAdding}
          stepKey={stepKey}
          title={addLabel}
          onCreated={(member) => {
            setInviteMember(member)
            if (props.multiple) {
              if (!props.value.includes(member.id)) {
                props.onChange([...props.value, member.id])
              }
            } else {
              props.onChange(member.id)
            }
          }}
        />
      ) : null}
      {inviteMember && (
        <InviteMemberDialog
          member={inviteMember}
          onClose={() => setInviteMember(null)}
        />
      )}
    </div>
  )
}

function MemberCheck({
  id,
  name,
  checked,
  disabled,
  onToggle,
}: {
  id: string
  name: string
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm select-none',
        checked
          ? 'bg-primary/5 font-semibold'
          : 'text-muted-foreground hover:bg-accent/40',
        disabled ? 'cursor-not-allowed opacity-60' : null,
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="size-4 accent-primary"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
      />
      {name}
    </label>
  )
}
