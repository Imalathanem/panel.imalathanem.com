import { apiClient } from '@/lib/api'
import { MEMBER_ROLES, type MemberRole } from '@/lib/process'

export interface RoleOption {
  id: string
  name: string
  permissions: string[]
}

export interface CustomRole extends RoleOption {
  selectedPermissions: string[]
}

export interface RoleCatalog {
  groups: {
    label: string
    options: { id: string; label: string; requires: string[] }[]
  }[]
  presets: RoleOption[]
  roles: CustomRole[]
}

export const rolesQueryKey = ['roles'] as const

export const rolesService = {
  async list(): Promise<RoleCatalog> {
    return (await apiClient.get<RoleCatalog>('/roles')).data
  },
  async save(
    id: string | undefined,
    payload: { name: string; permissions: string[] },
  ): Promise<CustomRole> {
    const response = id
      ? await apiClient.patch<CustomRole>(`/roles/${id}`, payload)
      : await apiClient.post<CustomRole>('/roles', payload)
    return response.data
  },
}

export function roleAssignment(
  id: string,
): { role: MemberRole } | { roleId: string } {
  const preset = MEMBER_ROLES.find((role) => role === id)
  return preset ? { role: preset } : { roleId: id }
}

export function expandRolePermissions(
  catalog: RoleCatalog,
  selected: readonly string[],
): Set<string> {
  const options = catalog.groups.flatMap(({ options }) => options)
  const result = new Set<string>()
  function add(id: string) {
    if (result.has(id)) return
    result.add(id)
    options.find((option) => option.id === id)?.requires.forEach(add)
  }
  selected.forEach(add)
  return result
}
