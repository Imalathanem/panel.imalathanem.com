import { apiClient } from '@/lib/api'
import type { ReportRangeParams, ReportSummary } from '@/types/report.types'

export const reportsService = {
  async getSummary(params: ReportRangeParams = {}): Promise<ReportSummary> {
    const response = await apiClient.get<ReportSummary>('/reports/summary', {
      params,
    })
    return response.data
  },
}
