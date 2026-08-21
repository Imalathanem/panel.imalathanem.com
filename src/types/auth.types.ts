import type { MemberRole, ProcessStep, UserRole } from '@/lib/process'

export interface Organization {
  id: string
  name: string
  slug: string
  processSteps: ProcessStep[] | null
  processConfiguredAt: string | null
  availableRoles: MemberRole[]
}

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  status: 'active' | 'disabled'
  organizationId: string
}

export interface AuthSession {
  user: User
  organization: Organization
  accessToken: string
  refreshToken: string
}

export interface AuthProfile {
  user: User
  organization: Organization
}

export interface ApiErrorResponse {
  message: string | string[]
  statusCode: number
}

/** Tüm liste uçlarının ortak yanıt zarfı. */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
