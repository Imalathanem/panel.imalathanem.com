import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NewAccountDialog } from '@/components/accounts/NewAccountDialog'
import { NewStockDialog } from '@/components/stock/NewStockDialog'
import { NewWorkOrderDialog } from '@/components/work-orders/NewWorkOrderDialog'
import { accountsService } from '@/services/accounts.service'
import { stockService } from '@/services/stock.service'
import { workOrdersService } from '@/services/work-orders.service'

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
  unitPrices: {},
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
  taxOffice: '',
  district: '',
  email: '',
  paymentTermDays: null,
  balance: 0,
  currency: 'TRY' as const,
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
      unitPrices: {},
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
        'unitPrices',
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
      [
        'address',
        'city',
        'currency',
        'name',
        'note',
        'phone',
        'taxNumber',
        'taxOffice',
        'district',
        'email',
        'paymentTermDays',
        'type',
      ].sort(),
    )
  })

  it('iş emri: açılışta yalnızca başlık ve müşteri alanları gövdeye girer', async () => {
    vi.mocked(workOrdersService.create).mockResolvedValue({
      id: 'wo1',
      code: 'İE-2026-0001',
      title: 'Mutfak dolabı',
      customerId: 'c1',
      customerName: 'Test Mobilya',
      productId: null,
      productName: '',
      quantity: null,
      unit: null,
      status: 'bekliyor',
      progress: 0,
      dueDate: null,
      createdAt: '',
      updatedAt: '',
      assigneeName: null,
      note: null,
      quotes: [],
      approvedQuoteId: null,
      approvedAmount: null,
      steps: [],
      activity: [],
    })

    renderInApp(<NewWorkOrderDialog open onOpenChange={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Başlık'), 'Mutfak dolabı')

    // Müşteri seçicisi: odaklan, listeden seç.
    await userEvent.click(screen.getByLabelText('Müşteri'))
    await userEvent.click(await screen.findByText('Test Mobilya'))

    // Ürün, termin, miktar ve sorumlu açılışta sorulmaz: adımlar ilerledikçe
    // detay ekranından girilir.
    expect(screen.queryByLabelText('Ürün')).toBeNull()
    expect(screen.queryByLabelText('Termin')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Oluştur' }))

    await waitFor(() => expect(workOrdersService.create).toHaveBeenCalled())

    const payload = vi.mocked(workOrdersService.create).mock.calls[0]?.[0]
    expect(payload?.customerId).toBe('c1')
    expect(payload?.title).toBe('Mutfak dolabı')
    expect(Object.keys(payload ?? {}).sort()).toEqual(
      ['customerId', 'customerName', 'title'].sort(),
    )
  })
})
