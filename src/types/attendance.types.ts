/** API'deki attendance.types.ts ile ayni sozlesme. */
export const ATTENDANCE_STATUSES = [
  'present',
  'half',
  'absent',
  'leave',
] as const
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Geldi',
  half: 'Yarım gün',
  absent: 'Gelmedi',
  leave: 'İzinli',
}

/** Tablo hucresinde tek harf: ekranda 31 gun sigsin. */
export const ATTENDANCE_STATUS_SHORT: Record<AttendanceStatus, string> = {
  present: 'G',
  half: 'Y',
  absent: 'X',
  leave: 'İ',
}

export interface AttendanceEmployee {
  id: string
  name: string
  phone: string | null
  note: string | null
  deleted: boolean
}

export interface AttendanceEntry {
  employeeId: string
  date: string
  status: AttendanceStatus
  overtimeHours: number | null
  note: string | null
}

export interface AttendanceTotals {
  employeeId: string
  present: number
  half: number
  absent: number
  leave: number
  workedDays: number
  overtimeHours: number
}

export interface AttendanceMonth {
  month: string
  employees: AttendanceEmployee[]
  entries: AttendanceEntry[]
  totals: AttendanceTotals[]
}

export interface EmployeeInput {
  name: string
  phone?: string | null
  note?: string | null
}

export interface DayEntryInput {
  employeeId: string
  /** null: kaydi sil. */
  status: AttendanceStatus | null
  overtimeHours?: number | null
  note?: string | null
}
