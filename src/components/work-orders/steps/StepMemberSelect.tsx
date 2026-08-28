import { useQuery } from '@tanstack/react-query'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import type { ProcessStep } from '@/lib/process'
import { workOrdersService } from '@/services/work-orders.service'

interface StepMemberSelectProps {
  stepKey: ProcessStep
  id: string
  label: string
  value: string
  onChange: (memberId: string) => void
  disabled?: boolean
  error?: string
  /** Kayıtlı kişi ekipten çıkmışsa isim yine de görünsün. */
  fallbackName?: string
}

/**
 * Adım ataması ekipten seçilir; rol sunucuda `:key`'den türediği için
 * bileşen yalnızca adım anahtarını bilir.
 */
export function StepMemberSelect({
  stepKey,
  id,
  label,
  value,
  onChange,
  disabled,
  error,
  fallbackName,
}: StepMemberSelectProps) {
  const membersQuery = useQuery({
    queryKey: ['work-orders', 'step-members', stepKey],
    queryFn: () => workOrdersService.listStepMembers(stepKey),
  })

  const members = membersQuery.data ?? []
  const missing = Boolean(
    value && !members.some((member) => member.id === value),
  )

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        value={value}
        disabled={disabled || membersQuery.isPending}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">
          {membersQuery.isPending ? 'Yükleniyor...' : 'Seçilmedi'}
        </option>
        {missing ? (
          <option value={value}>{fallbackName || 'Ekipten çıkmış kişi'}</option>
        ) : null}
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </Select>
      {membersQuery.isError ? (
        <p className="text-[0.8rem] font-medium text-destructive">
          Ekip listesi alınamadı.
        </p>
      ) : null}
      {!membersQuery.isPending &&
      !membersQuery.isError &&
      members.length === 0 ? (
        <p className="text-[0.8rem] text-muted-foreground">
          Bu adıma atanabilecek ekip üyesi yok. Ekip sayfasından üye ekleyin.
        </p>
      ) : null}
      {error ? (
        <p className="text-[0.8rem] font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  )
}
