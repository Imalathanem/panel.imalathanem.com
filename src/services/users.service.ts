import { apiClient } from '@/lib/api'
import type { CreateMemberFormValues } from '@/schemas/member.schema'
import type { User } from '@/types/auth.types'
import { roleAssignment } from './roles.service'
import type { MemberRole } from '@/lib/process'

export type InvitationChannel = 'email' | 'sms'

export const usersService = {
  async list(): Promise<User[]> {
    const response = await apiClient.get<User[]>('/users')
    return response.data
  },

  async create(payload: CreateMemberFormValues): Promise<User> {
    const { role, ...member } = payload
    const response = await apiClient.post<User>('/users', {
      ...member,
      email: member.email || undefined,
      phone: member.phone || undefined,
      ...roleAssignment(role),
    })
    return response.data
  },

  async invite(
    id: string,
    channel: InvitationChannel,
    destination: string,
  ): Promise<void> {
    await apiClient.post(`/users/${id}/invitations`, { channel, destination })
  },

  /** Şifresini unutan üyeye sahip yeni şifre verir. */
  async setPassword(id: string, password: string): Promise<void> {
    await apiClient.patch(`/users/${id}/password`, { password })
  },

  async update(
    id: string,
    payload: {
      role?: MemberRole
      roleId?: string
      status?: 'active' | 'disabled'
    },
  ): Promise<User> {
    const response = await apiClient.patch<User>(`/users/${id}`, payload)
    return response.data
  },
}
