import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NewAccountDialog } from '@/components/accounts/NewAccountDialog'
import { NewProductionDialog } from '@/components/production/NewProductionDialog'
import { NewStockDialog } from '@/components/stock/NewStockDialog'
import { NewWorkOrderDialog } from '@/components/work-orders/NewWorkOrderDialog'
import { accountsService } from '@/services/accounts.service'
import { productionService } from '@/services/production.service'
import { stockService } from '@/services/stock.service'
import { workOrdersService } from '@/services/work-orders.service'

vi.mock('@/services/production.service', () => ({
  productionService: { create: vi.fn(), list: vi.fn() },
}))
vi.mock('@/services/stock.service', () => ({
  stockService: { create: vi.fn(), list: vi.fn(), getById: vi.fn() },
}))
vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { create: vi.fn(), list: vi.fn() },
}))
vi.mock('@/services/accounts.service', () => ({
  accountsService: { create: vi.fn(), list: vi.fn() },
}))

// ProductPicker, stok karti acma yetkisini rolden okur; testte sahip rolu.
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: { user: { role: 'owner' } } }),
}))

const STOCK_ITEM = {
  id: 'st1',
  code: 'SK-0001',
  name: 'MDF 18mm',
  sku: 'MDF-18',
  quantity: 40,
  unit: 'metrekare' as const,
  units: ['metre' as const, 'metrekare' as const],
  minLevel: 5,
  location: 'A-1',
  createdAt: '',
  updatedAt: '',
  note: null,
  movements: [],
}

const CUSTOMER = {
  id: 'c1',
  code: 'CR-0001',
  name: 'Test Mobilya',
  type: 'musteri' as const,
  phone: '',
  city: '',
  address: '',
  taxNumber: '',
  balance: 0,
  createdAt: '',
  updatedAt: '',
  note: null,
  transactions: [],
}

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
    vi.mocked(stockService.list).mockResolvedValue({
      items: [STOCK_ITEM],
      total: 1,
      page: 1,
      pageSize: 8,
    })
    vi.mocked(accountsService.list).mockResolvedValue({
      items: [CUSTOMER],
      total: 1,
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
      units: ['adet'],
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
      [
        'location',
        'minLevel',
        'name',
        'note',
        'quantity',
        'sku',
        'unit',
        'units',
      ].sort(),
    )
  })

  it('cari: yeni opsiyonel alanlar gövdeye eksiksiz gider', async () => {
    vi.mocked(accountsService.create).mockResolvedValue(CUSTOMER)

    renderInApp(<NewAccountDialog open onOpenChange={vi.fn()} />)

    await userEvent.type(
      screen.getByLabelText('Ad soyad / unvan'),
      'Test Mobilya',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Oluştur' }))

    await waitFor(() => expect(accountsService.create).toHaveBeenCalled())

    const payload = vi.mocked(accountsService.create).mock.calls[0]?.[0]
    expect(Object.keys(payload ?? {}).sort()).toEqual(
      ['address', 'city', 'name', 'note', 'phone', 'taxNumber', 'type'].sort(),
    )
  })

  it('iş emri: seçicilerden gelen ad alanları gövdeye sızmaz', async () => {
    vi.mocked(workOrdersService.create).mockResolvedValue({
      id: 'wo1',
      code: 'İE-2026-0001',
      customerId: 'c1',
      customerName: 'Test Mobilya',
      productId: 'st1',
      productName: 'MDF 18mm',
      quantity: 1,
      unit: 'metre',
      status: 'bekliyor',
      progress: 0,
      dueDate: '',
      createdAt: '',
      updatedAt: '',
      assigneeName: null,
      note: null,
      quotes: [],
      approvedQuoteId: null,
      approvedAmount: null,
      activity: [],
    })

    renderInApp(<NewWorkOrderDialog open onOpenChange={vi.fn()} />)

    // Müşteri seçicisi: odaklan, listeden seç.
    await userEvent.click(screen.getByLabelText('Müşteri'))
    await userEvent.click(await screen.findByText('Test Mobilya'))

    // Ürün seçicisi stok kartlarından besleniyor.
    await userEvent.click(screen.getByLabelText('Ürün'))
    await userEvent.click(await screen.findByText('MDF 18mm'))

    await userEvent.type(screen.getByLabelText('Termin'), '2026-10-01')
    await userEvent.click(screen.getByRole('button', { name: 'Oluştur' }))

    await waitFor(() => expect(workOrdersService.create).toHaveBeenCalled())

    const payload = vi.mocked(workOrdersService.create).mock.calls[0]?.[0]
    expect(payload?.productId).toBe('st1')
    // Birim, seçilen ürünün tanımlı birimlerinden biri olmalı.
    expect(STOCK_ITEM.units).toContain(payload?.unit)
    expect(Object.keys(payload ?? {}).sort()).toEqual(
      [
        'assigneeName',
        'customerId',
        'customerName',
        'dueDate',
        'note',
        'productId',
        'productName',
        'quantity',
        'unit',
      ].sort(),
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
