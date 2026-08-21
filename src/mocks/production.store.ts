import type {
  CreateProductionInput,
  ProductionJob,
  ProductionListParams,
  ProductionStats,
  ProductionStatus,
} from '@/types/production.types'
import { PRODUCTION_STATUS_LABELS } from '@/lib/production'
import { SEED_PRODUCTION } from './production.seed'

/** Sayfa yenilenince seed’e döner — beklenen davranış. */
let jobs: ProductionJob[] = structuredClone(SEED_PRODUCTION)

function parseCodeSuffix(code: string): number {
  const match = /ÜR-\d{4}-(\d+)$/.exec(code)
  return match ? Number(match[1]) : 0
}

function nextCode(): string {
  const year = new Date().getFullYear()
  const max = jobs.reduce(
    (acc, job) => Math.max(acc, parseCodeSuffix(job.code)),
    0,
  )
  return `ÜR-${year}-${String(max + 1).padStart(4, '0')}`
}

function nextId(): string {
  return `pr-${crypto.randomUUID().slice(0, 8)}`
}

function sortJobs(
  list: ProductionJob[],
  sort: ProductionListParams['sort'] = 'yeni',
): ProductionJob[] {
  const copy = [...list]
  if (sort === 'termin') {
    return copy.sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
    )
  }
  if (sort === 'durum') {
    const order: ProductionStatus[] = [
      'kuyrukta',
      'uretimde',
      'kalite',
      'tamamlandi',
    ]
    return copy.sort(
      (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
    )
  }
  return copy.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export const productionStore = {
  list(params: ProductionListParams = {}): ProductionJob[] {
    const search = params.search?.trim().toLocaleLowerCase('tr-TR') ?? ''
    const status = params.status ?? 'hepsi'

    let result = jobs.filter((job) => {
      if (status !== 'hepsi' && job.status !== status) return false
      if (!search) return true
      const haystack =
        `${job.code} ${job.productName} ${job.workOrderCode ?? ''}`.toLocaleLowerCase(
          'tr-TR',
        )
      return haystack.includes(search)
    })

    result = sortJobs(result, params.sort)
    if (params.limit !== undefined) result = result.slice(0, params.limit)
    return structuredClone(result)
  },

  getById(id: string): ProductionJob | null {
    const found = jobs.find((job) => job.id === id)
    return found ? structuredClone(found) : null
  },

  getStats(): ProductionStats {
    return {
      queued: jobs.filter((j) => j.status === 'kuyrukta').length,
      running: jobs.filter((j) => j.status === 'uretimde').length,
      quality: jobs.filter((j) => j.status === 'kalite').length,
      completed: jobs.filter((j) => j.status === 'tamamlandi').length,
    }
  },

  create(payload: CreateProductionInput): ProductionJob {
    const now = new Date().toISOString()
    const created: ProductionJob = {
      id: nextId(),
      code: nextCode(),
      productName: payload.productName,
      quantity: payload.quantity,
      unit: payload.unit,
      status: 'kuyrukta',
      progress: 0,
      dueDate: new Date(payload.dueDate).toISOString(),
      createdAt: now,
      updatedAt: now,
      assigneeName: payload.assigneeName ?? null,
      workOrderCode: payload.workOrderCode || null,
      note: payload.note ?? null,
      activity: [
        {
          id: `pa-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'created',
          message: 'Üretim emri oluşturuldu',
        },
      ],
    }
    jobs = [created, ...jobs]
    return structuredClone(created)
  },

  updateStatus(id: string, status: ProductionStatus): ProductionJob {
    const index = jobs.findIndex((job) => job.id === id)
    if (index < 0) throw new Error('Üretim emri bulunamadı')

    const current = jobs[index]!
    const now = new Date().toISOString()
    const progressByStatus: Record<ProductionStatus, number> = {
      kuyrukta: Math.min(current.progress, 10),
      uretimde: Math.max(current.progress, 40),
      kalite: Math.max(current.progress, 85),
      tamamlandi: 100,
    }

    const updated: ProductionJob = {
      ...current,
      status,
      progress: progressByStatus[status],
      updatedAt: now,
      activity: [
        {
          id: `pa-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: 'status',
          message: `Durum: ${PRODUCTION_STATUS_LABELS[status]}`,
        },
        ...current.activity,
      ],
    }

    jobs = [...jobs.slice(0, index), updated, ...jobs.slice(index + 1)]
    return structuredClone(updated)
  },
}
