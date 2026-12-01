import { apiClient } from '@/lib/api'
import type { ProcessStep } from '@/lib/process'
import type { Organization, OrganizationBilling } from '@/types/auth.types'

export const organizationsService = {
  async getMe(): Promise<Organization> {
    const response = await apiClient.get<Organization>('/organizations/me')
    return response.data
  },

  async updateProcessSteps(steps: ProcessStep[]): Promise<Organization> {
    const response = await apiClient.patch<Organization>(
      '/organizations/me/process-steps',
      { steps },
    )
    return response.data
  },

  async updateBilling(payload: OrganizationBilling): Promise<Organization> {
    const response = await apiClient.patch<Organization>(
      '/organizations/me/billing',
      payload,
    )
    return response.data
  },
}
