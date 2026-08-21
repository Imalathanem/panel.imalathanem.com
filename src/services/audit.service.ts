import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type { AuditEntry, AuditListParams } from '@/types/audit.types'

export const auditService = {
  async list(params: AuditListParams = {}): Promise<Paginated<AuditEntry>> {
    const response = await apiClient.get<Paginated<AuditEntry>>('/audit', {
      params,
    })
    return response.data
  },
}
