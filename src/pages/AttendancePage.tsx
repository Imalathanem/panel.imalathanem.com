import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Trash2, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { FormError } from '@/components/FormError'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { currentMonth, isWeekend, monthDays } from '@/lib/attendance'
import { canManageAttendance } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { attendanceService } from '@/services/attendance.service'
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_SHORT,
  type AttendanceEmployee,
  type AttendanceMonth,
  type AttendanceStatus,
} from '@/types/attendance.types'

const STATUS_TONE: Record<AttendanceStatus, string> = {
  present: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  half: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  absent: 'bg-red-500/15 text-red-700 dark:text-red-300',
  leave: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
}

function shiftMonth(month: string, delta: number): string {
  const [year, index] = month.split('-').map(Number)
  return currentMonth(new Date(year, index - 1 + delta, 1))
}

/** Boş → Geldi → Yarım → Gelmedi → İzinli → boş. */
function nextStatus(status: AttendanceStatus | null): AttendanceStatus | null {
  if (status === null) return ATTENDANCE_STATUSES[0]
  const next = ATTENDANCE_STATUSES.indexOf(status) + 1
  return next < ATTENDANCE_STATUSES.length ? ATTENDANCE_STATUSES[next] : null
}

function EmployeeDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  const create = useMutation({
    mutationFn: attendanceService.createEmployee,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] })
      setName('')
      setPhone('')
      onOpenChange(false)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    create.mutate({ name: name.trim(), phone: phone.trim() || null })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Personel ekle">
      <form onSubmit={submit} className="space-y-4">
        <FormError error={create.error} />
        <Input
          aria-label="Ad soyad"
          placeholder="Ad soyad"
          value={name}
          maxLength={80}
          required
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          aria-label="Telefon (isteğe bağlı)"
          placeholder="Telefon (isteğe bağlı)"
          value={phone}
          maxLength={30}
          onChange={(event) => setPhone(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button type="submit" disabled={create.isPending || !name.trim()}>
            {create.isPending ? 'Ekleniyor...' : 'Ekle'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function MonthGrid({
  data,
  canEdit,
  onDelete,
}: {
  data: AttendanceMonth
  canEdit: boolean
  onDelete: (employee: AttendanceEmployee) => void
}) {
  const queryClient = useQueryClient()
  const days = monthDays(data.month)
  const queryKey = ['attendance', data.month]

  const statusOf = new Map(
    data.entries.map((entry) => [
      `${entry.employeeId}|${entry.date}`,
      entry.status,
    ]),
  )
  const totalsOf = new Map(data.totals.map((row) => [row.employeeId, row]))

  const save = useMutation({
    mutationFn: ({
      employeeId,
      date,
      status,
    }: {
      employeeId: string
      date: string
      status: AttendanceStatus | null
    }) => attendanceService.saveDay(date, [{ employeeId, status }]),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })

  return (
    <div className="space-y-3">
      <FormError error={save.error} />
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="sticky left-0 z-10 min-w-40 bg-muted px-3 py-2 text-left font-medium">
                Personel
              </th>
              {days.map((date) => (
                <th
                  key={date}
                  className={cn(
                    'min-w-8 px-1 py-2 text-center text-xs font-medium',
                    isWeekend(date) && 'text-muted-foreground',
                  )}
                >
                  {Number(date.slice(8))}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium">Çalışılan</th>
            </tr>
          </thead>
          <tbody>
            {data.employees.map((employee) => (
              <tr key={employee.id} className="border-t border-border">
                <td className="sticky left-0 z-10 bg-background px-3 py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'truncate',
                        employee.deleted &&
                          'text-muted-foreground line-through',
                      )}
                    >
                      {employee.name}
                    </span>
                    {canEdit && !employee.deleted ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => onDelete(employee)}
                      >
                        <span className="sr-only">
                          {employee.name} personelini sil
                        </span>
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </td>
                {days.map((date) => {
                  const status = statusOf.get(`${employee.id}|${date}`) ?? null
                  return (
                    <td key={date} className="p-0.5 text-center">
                      <button
                        type="button"
                        disabled={!canEdit || employee.deleted}
                        className={cn(
                          'relative size-7 rounded text-xs font-semibold transition-colors',
                          status
                            ? STATUS_TONE[status]
                            : 'text-muted-foreground/40 hover:bg-accent',
                          isWeekend(date) && !status && 'bg-muted/40',
                        )}
                        onClick={() =>
                          save.mutate({
                            employeeId: employee.id,
                            date,
                            status: nextStatus(status),
                          })
                        }
                      >
                        <span className="sr-only">
                          {employee.name}, {date}:{' '}
                          {status ? ATTENDANCE_STATUS_LABELS[status] : 'boş'}
                        </span>
                        <span aria-hidden="true">
                          {status ? ATTENDANCE_STATUS_SHORT[status] : '·'}
                        </span>
                      </button>
                    </td>
                  )
                })}
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {totalsOf.get(employee.id)?.workedDays ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Hücreye dokunarak değiştirin:{' '}
        {ATTENDANCE_STATUSES.map(
          (status) =>
            `${ATTENDANCE_STATUS_SHORT[status]} ${ATTENDANCE_STATUS_LABELS[status]}`,
        ).join(' · ')}
      </p>
    </div>
  )
}

/** Personel listesi ve aylık puantaj. Ücretsiz planda da açıktır. */
export function AttendancePage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const canEdit = canManageAttendance(profile?.user)
  const [month, setMonth] = useState(currentMonth())
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<AttendanceEmployee | null>(null)

  const query = useQuery({
    queryKey: ['attendance', month],
    queryFn: () => attendanceService.getMonth(month),
  })

  const remove = useMutation({
    mutationFn: (employee: AttendanceEmployee) =>
      attendanceService.deleteEmployee(employee.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] })
      setRemoving(null)
    },
  })

  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString(
    'tr-TR',
    { month: 'long', year: 'numeric' },
  )

  return (
    <>
      <PageHeader
        title="Puantaj"
        description="Personelin günlük devam durumunu tutun."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Önceki ay"
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <ChevronLeft />
            </Button>
            <span className="min-w-28 text-center text-sm font-medium capitalize">
              {monthLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Sonraki ay"
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <ChevronRight />
            </Button>
            {canEdit ? (
              <Button type="button" onClick={() => setAdding(true)}>
                <Plus />
                Personel
              </Button>
            ) : null}
          </>
        }
      />

      <QueryState
        query={query}
        skeleton={<Skeleton className="h-64 w-full" />}
        isEmpty={(data) => data.employees.length === 0}
        empty={
          <EmptyState
            icon={Users}
            title="Henüz personel yok"
            description="Puantaj tutmak için önce personel ekleyin."
            action={
              canEdit ? (
                <Button type="button" onClick={() => setAdding(true)}>
                  <Plus />
                  Personel ekle
                </Button>
              ) : undefined
            }
          />
        }
      >
        {(data) => (
          <MonthGrid data={data} canEdit={canEdit} onDelete={setRemoving} />
        )}
      </QueryState>

      <EmployeeDialog open={adding} onOpenChange={setAdding} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        title="Personeli sil"
        description={`${removing?.name ?? ''} listeden kaldırılır; geçmiş puantaj kayıtları korunur.`}
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() => removing && remove.mutate(removing)}
      />
    </>
  )
}
