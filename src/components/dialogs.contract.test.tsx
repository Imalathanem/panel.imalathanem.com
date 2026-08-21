import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NewProductionDialog } from '@/components/production/NewProductionDialog'
import { NewStockDialog } from '@/components/stock/NewStockDialog'
import { productionService } from '@/services/production.service'
import { stockService } from '@/services/stock.service'
import { workOrdersService } from '@/services/work-orders.service'

vi.mock('@/services/production.service', () => ({
  productionService: { create: vi.fn(), list: vi.fn() },
}))
vi.mock('@/services/stock.service', () => ({
  stockService: { create: vi.fn(), list: vi.fn() },
}))
vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { create: vi.fn(), list: vi.fn() },
}))

/**
 * API tarafinda forbidNonWhitelisted acik: DTO'da tanimli olmayan tek bir alan
 * butun istegi 400 yapar. Bu testler gonderilen govdenin tam sekline bakar —
 * forma sadece ekran icin eklenen bir alan (ornegin workOrderCode) govdeye
 * sizarsa burada patlar.
 */
function renderInApp(node: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{node}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('oluşturma diyaloglarının gövde sözleşmesi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(workOrdersService.list).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 8,
    })
  })

  it('stok: gövde yalnızca DTO alanlarını taşır', async () => {
    vi.mocked(stockService.create).mockResolvedValue({
      id: 's1',
      code: 'SK-0001',
      name: 'Mese',
      sku: 'MSE-1',
      quantity: 10,
      unit: 'adet',
      minLevel: 2,
      location: 'A-1',
      createdAt: '',
      updatedAt: '',
      note: null,
      movements: [],
    })

    renderInApp(<NewStockDialog open onOpenChange={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Malzeme'), 'Mese')
    await userEvent.type(screen.getByLabelText('SKU'), 'MSE-1')
    await userEvent.type(screen.getByLabelText('Raf / konum'), 'A-1')
    await userEvent.click(screen.getByRole('button', { name: 'Oluştur' }))

    await waitFor(() => expect(stockService.create).toHaveBeenCalled())

    const payload = vi.mocked(stockService.create).mock.calls[0]?.[0]
    expect(Object.keys(payload ?? {}).sort()).toEqual(
      ['location', 'minLevel', 'name', 'note', 'quantity', 'sku', 'unit'].sort(),
    )
  })

  it('üretim: seçici için tutulan workOrderCode gövdeye sızmaz', async () => {
    vi.mocked(productionService.create).mockResolvedValue({
      id: 'p1',
      code: 'ÜR-2026-0001',
      productName: 'Dolap',
      quantity: 1,
      unit: 'adet',
      status: 'kuyrukta',
      progress: 0,
      dueDate: '',
      createdAt: '',
      updatedAt: '',
      assigneeName: null,
      workOrderId: null,
      workOrderCode: null,
      note: null,
      activity: [],
    })

    renderInApp(<NewProductionDialog open onOpenChange={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Ürün'), 'Dolap')
    await userEvent.type(screen.getByLabelText('Termin'), '2026-10-01')
    await userEvent.click(screen.getByRole('button', { name: 'Oluştur' }))

    await waitFor(() => expect(productionService.create).toHaveBeenCalled())

    const payload = vi.mocked(productionService.create).mock.calls[0]?.[0]
    expect(payload).not.toHaveProperty('workOrderCode')
    expect(Object.keys(payload ?? {}).sort()).toEqual(
      [
        'assigneeName',
        'dueDate',
        'note',
        'productName',
        'quantity',
        'unit',
        'workOrderId',
      ].sort(),
    )
  })
})
