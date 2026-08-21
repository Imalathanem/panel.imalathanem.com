import { apiClient } from '@/lib/api'
import type { CreateMemberFormValues } from '@/schemas/member.schema'
import type { User } from '@/types/auth.types'
import type { MemberRole } from '@/lib/process'

export const usersService = {
  async list(): Promise<User[]> {
    const response = await apiClient.get<User[]>('/users')
    return response.data
  },

  async create(payload: CreateMemberFormValues): Promise<User> {
    const response = await apiClient.post<User>('/users', payload)
    return response.data
  },

  async update(
    id: string,
    payload: { role?: MemberRole; status?: 'active' | 'disabled' },
  ): Promise<User> {
    const response = await apiClient.patch<User>(`/users/${id}`, payload)
    return response.data
  },
}
