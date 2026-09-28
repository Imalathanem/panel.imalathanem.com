import { STEP_TO_ROLES, type ProcessStep, type UserRole } from '@/lib/process'

export function canManageTeam(role: UserRole | undefined): boolean {
  return role === 'owner'
}

export function canEditSettings(role: UserRole | undefined): boolean {
  return role === 'owner'
}

export function canCreateWorkOrder(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'teklif'
}

export function canAdvanceWorkOrder(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'usta' || role === 'sofor'
}

/**
 * Adım kaydetme yetkisi adıma bağlıdır: adımın rolü ya da sahip.
 * Sunucu da aynı kuralı uygular (STEP_TO_ROLES + owner).
 */
export function canSaveWorkOrderStep(
  role: UserRole | undefined,
  step: ProcessStep,
): boolean {
  if (role === 'owner') return true
  if (!role) return false
  return STEP_TO_ROLES[step].some((allowed) => allowed === role)
}

export function canManageStock(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'usta'
}

/**
 * Teklif girme ve karar verme yetkisi. Teklifler her role görünür (okuma),
 * yalnızca ekleme ve onay/red bu rollerle sınırlı.
 */
export function canManageQuotes(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'teklif'
}

/** Mali özet (ciro, alacak). Sunucu GET /reports/summary için aynı kuralı uygular. */
export function canViewReports(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'teklif'
}

/** Cari bakiye ve hareketleri görme/yönetme; sunucu /customers için aynı kuralı uygular. */
export function canManageAccounts(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'teklif'
}
