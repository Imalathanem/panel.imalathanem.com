import type { MemberRole, ProcessStep, UserRole } from '@/lib/process'

export interface Organization {
  id: string
  name: string
  slug: string
  processSteps: ProcessStep[] | null
  processConfiguredAt: string | null
  availableRoles: MemberRole[]
  billing: OrganizationBilling | null
  subscription: OrganizationSubscription
}

/** paid: ödeme işaretli; trial: 15 günlük deneme; free: yalnızca puantaj + reklam. */
export type OrganizationPlan = 'paid' | 'trial' | 'free'

export interface OrganizationSubscription {
  plan: OrganizationPlan
  trialEndsAt: string
  paidUntil: string | null
}

export interface OrganizationBilling {
  legalName: string
  taxNumber: string
  taxOffice: string
  address: string
  district: string
  city: string
  phone: string
  email: string
  iban: string | null
  invoiceSeries: string
}

export interface User {
  invitationPending?: boolean
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  roleId?: string
  roleName?: string
  permissions?: string[]
  status: 'active' | 'disabled'
  organizationId: string
}

/** Refresh token yanitta yok: sunucu httpOnly cerezde tutar. */
export interface AuthSession {
  user: User
  organization: Organization
  accessToken: string
}

/** Kullanicinin acik oturumu (cihaz). */
export interface SessionInfo {
  id: string
  userAgent: string
  ip: string
  createdAt: string
  lastUsedAt: string
  current: boolean
}

export interface AuthProfile {
  user: User
  organization: Organization
}

export interface ApiErrorResponse {
  message: string | string[]
  statusCode: number
  /** Ornegin PLAN_REQUIRED: deneme bitti, modul ucretli. */
  code?: string
}

/** Tüm liste uçlarının ortak yanıt zarfı. */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
