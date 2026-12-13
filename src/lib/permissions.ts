import { STEP_TO_ROLES, type ProcessStep, type UserRole } from '@/lib/process'

type Subject =
  UserRole | { role: UserRole; permissions?: readonly string[] } | undefined

export function hasAccess(
  subject: Subject,
  permission: string,
  ...presets: UserRole[]
): boolean {
  const role = typeof subject === 'string' ? subject : subject?.role
  if (role === 'owner') return true
  if (role === 'custom') {
    return (
      typeof subject === 'object' &&
      subject.permissions?.includes(permission) === true
    )
  }
  return role !== undefined && presets.includes(role)
}

const members: UserRole[] = ['olcu', 'teklif', 'usta', 'sofor']

export const canManageTeam = (subject: Subject) =>
  (typeof subject === 'string' ? subject : subject?.role) === 'owner'
export const canEditSettings = canManageTeam
export const canCreateWorkOrder = (subject: Subject) =>
  hasAccess(subject, 'work.write', 'teklif')
export const canAdvanceWorkOrder = (subject: Subject) =>
  hasAccess(subject, 'work.advance', 'usta', 'sofor')
export const canReadWorkOrders = (subject: Subject) =>
  hasAccess(subject, 'work.read', ...members)
export const canAddWorkNote = (subject: Subject) =>
  hasAccess(subject, 'work.note', ...members)
export const canSaveWorkOrderStep = (subject: Subject, step: ProcessStep) =>
  hasAccess(subject, `step.${step}`, ...STEP_TO_ROLES[step])
export const canViewStock = (subject: Subject) =>
  hasAccess(subject, 'stock.read', ...members)
export const canManageStock = (subject: Subject) =>
  hasAccess(subject, 'stock.write', 'usta')
export const canViewQuotes = (subject: Subject) =>
  hasAccess(subject, 'quote.read', ...members)
export const canPrintQuotes = (subject: Subject) =>
  hasAccess(subject, 'quote.read', 'teklif')
export const canManageQuotes = (subject: Subject) =>
  hasAccess(subject, 'quote.write', 'teklif')
export const canViewReports = (subject: Subject) =>
  hasAccess(subject, 'reports.finance', 'teklif')
export const canViewAccounts = (subject: Subject) =>
  hasAccess(subject, 'finance.read', 'teklif')
export const canManageAccounts = (subject: Subject) =>
  hasAccess(subject, 'finance.write', 'teklif')
export const canViewOperations = (subject: Subject) =>
  canReadWorkOrders(subject) && canViewStock(subject)

// Puantaj preset rollere acik degil: sahip ve izin verilen ozel roller.
export const canViewAttendance = (subject: Subject) =>
  hasAccess(subject, 'attendance.read')

export const canManageAttendance = (subject: Subject) =>
  hasAccess(subject, 'attendance.write')
