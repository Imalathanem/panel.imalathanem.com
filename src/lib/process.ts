export const PROCESS_STEPS = [
  'olcu',
  'teklif',
  'imalat',
  'teslimat',
  'montaj',
] as const

export type ProcessStep = (typeof PROCESS_STEPS)[number]

export const MEMBER_ROLES = ['olcu', 'teklif', 'usta', 'sofor'] as const

export type MemberRole = (typeof MEMBER_ROLES)[number]

export type UserRole = 'owner' | 'custom' | MemberRole

export const PROCESS_STEP_LABELS: Record<ProcessStep, string> = {
  olcu: 'Ölçü',
  teklif: 'Teklif',
  imalat: 'Üretim',
  teslimat: 'Sevkiyat',
  montaj: 'Montaj',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Sahip',
  custom: 'Özel rol',
  olcu: 'Ölçü',
  teklif: 'Teklif',
  usta: 'Usta',
  sofor: 'Şoför',
}

export const STEP_TO_ROLES: Record<ProcessStep, MemberRole[]> = {
  olcu: ['olcu'],
  teklif: ['teklif'],
  imalat: ['usta'],
  teslimat: ['sofor'],
  montaj: ['usta'],
}
