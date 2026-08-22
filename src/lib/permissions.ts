import type { UserRole } from '@/lib/process'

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

export function canCreateProduction(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'usta'
}

export function canAdvanceProduction(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'usta'
}

export function canCreateShipment(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'sofor'
}

export function canAdvanceShipment(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'sofor'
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

export function canManageAccounts(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'teklif'
}
