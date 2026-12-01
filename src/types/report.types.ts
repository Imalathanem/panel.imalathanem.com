import type { Currency, CurrencyTotals } from '@/types/account.types'
import type { ProductionStatus } from '@/types/production.types'
import type { ShipmentStatus } from '@/types/shipping.types'
import type { ProcessStep } from '@/lib/process'
import type { WorkOrderStatus } from '@/types/work-order.types'

export interface CountByKey<T extends string> {
  key: T
  count: number
}

export interface MonthlyCount {
  /** YYYY-MM */
  month: string
  count: number
}

export interface CriticalStockRow {
  id: string
  code: string
  name: string
  quantity: number
  minLevel: number
  unit: string
}

export interface CustomerBalanceRow {
  id: string
  code: string
  name: string
  balance: number
  currency: Currency
}

export interface ReportSummary {
  range: { from: string; to: string }
  workOrders: {
    total: number
    byStatus: CountByKey<WorkOrderStatus>[]
    byMonth: MonthlyCount[]
    avgCompletionDays: number | null
    overdue: number
  }
  production: {
    total: number
    byStatus: CountByKey<ProductionStatus>[]
  }
  shipping: {
    total: number
    byStatus: CountByKey<ShipmentStatus>[]
  }
  stock: {
    total: number
    criticalCount: number
    emptyCount: number
    critical: CriticalStockRow[]
  }
  customers: {
    receivableByCurrency: CurrencyTotals
    payableByCurrency: CurrencyTotals
    topDebtors: CustomerBalanceRow[]
  }
}

export interface ReportRangeParams {
  from?: string
  to?: string
}

/** Sahadaki ekip için günlük durum; mali veri içermez. */
export interface OperationsSummary {
  overdueWorkOrders: number
  criticalStock: number
  emptyStock: number
  /** Açık işlerin şu an beklediği adım. */
  byStep: CountByKey<ProcessStep>[]
  /** Termini geçmiş ya da önümüzdeki 7 günde dolacak açık işler. */
  upcoming: UpcomingWorkOrderRow[]
  /** Son 8 hafta, eskiden yeniye. */
  weekly: WeeklyFlow[]
  critical: CriticalStockRow[]
}

export interface UpcomingWorkOrderRow {
  id: string
  code: string
  title: string
  customerName: string
  dueDate: string
  status: WorkOrderStatus
  progress: number
}

export interface WeeklyFlow {
  /** Haftanın pazartesisi, YYYY-MM-DD */
  weekStart: string
  created: number
  completed: number
}
