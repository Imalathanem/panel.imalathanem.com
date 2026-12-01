import type { UserRole } from '@/lib/process'

export const AUDIT_ACTIONS = [
  'create',
  'update',
  'delete',
  'status',
  'movement',
  'transaction',
  'note',
  'upload',
  'quote',
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]

export const AUDIT_ENTITIES = [
  'customer',
  'work_order',
  'stock',
  'production',
  'shipment',
  'user',
  'organization',
  'file',
  'invoice',
  'payment',
  'cash_account',
] as const

export type AuditEntity = (typeof AUDIT_ENTITIES)[number]

export interface AuditEntry {
  id: string
  at: string
  actorName: string
  actorRole: UserRole
  action: AuditAction
  entity: AuditEntity
  entityId: string | null
  entityCode: string | null
  summary: string
  payload: Record<string, unknown> | null
}

export interface AuditListParams {
  entity?: AuditEntity
  entityId?: string
  action?: AuditAction
  actorUserId?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}
