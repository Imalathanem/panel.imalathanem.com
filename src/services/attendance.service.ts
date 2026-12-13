import { apiClient } from '@/lib/api'
import type {
  AttendanceEmployee,
  AttendanceEntry,
  AttendanceMonth,
  DayEntryInput,
  EmployeeInput,
} from '@/types/attendance.types'

export const attendanceService = {
  async getMonth(month: string): Promise<AttendanceMonth> {
    const response = await apiClient.get<AttendanceMonth>('/attendance', {
      params: { month },
    })
    return response.data
  },

  async createEmployee(payload: EmployeeInput): Promise<AttendanceEmployee> {
    const response = await apiClient.post<AttendanceEmployee>(
      '/attendance/employees',
      payload,
    )
    return response.data
  },

  async updateEmployee(
    id: string,
    payload: EmployeeInput,
  ): Promise<AttendanceEmployee> {
    const response = await apiClient.patch<AttendanceEmployee>(
      `/attendance/employees/${id}`,
      payload,
    )
    return response.data
  },

  async deleteEmployee(id: string): Promise<void> {
    await apiClient.delete(`/attendance/employees/${id}`)
  },

  async saveDay(
    date: string,
    entries: DayEntryInput[],
  ): Promise<AttendanceEntry[]> {
    const response = await apiClient.put<AttendanceEntry[]>(
      `/attendance/days/${date}`,
      { entries },
    )
    return response.data
  },
}
