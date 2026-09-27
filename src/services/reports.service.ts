import { apiClient } from '@/lib/api'
import type {
  OperationsSummary,
  ReportRangeParams,
  ReportSummary,
} from '@/types/report.types'

export const reportsService = {
  async getSummary(params: ReportRangeParams = {}): Promise<ReportSummary> {
    const response = await apiClient.get<ReportSummary>('/reports/summary', {
      params,
    })
    return response.data
  },

  /** Geciken iş ve kritik stok; mali veri yok, tüm rollere açık. */
  async getOperations(): Promise<OperationsSummary> {
    const response = await apiClient.get<OperationsSummary>(
      '/reports/operations',
    )
    return response.data
  },
}
