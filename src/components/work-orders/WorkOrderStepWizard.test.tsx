import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkOrderStepWizard } from '@/components/work-orders/WorkOrderStepWizard'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: {
    saveStep: vi.fn(),
    listStepMembers: vi.fn(),
    createStepMember: vi.fn(),
  },
}))

vi.mock('@/services/files.service', () => ({
  filesService: {
    getStatus: vi.fn().mockResolvedValue({ configured: false }),
    list: vi.fn(),
    upload: vi.fn(),
    download: vi.fn(),
    remove: vi.fn(),
  },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: { user: { role: 'owner' } } }),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ORDER: WorkOrder = {
  id: 'wo1',
  code: 'İE-2026-0001',
  title: 'Test işi',
  customerId: 'c1',
  customerName: 'Test Mobilya',
  productId: null,
  productName: '',
  quantity: null,
  unit: null,
  status: 'bekliyor',
  progress: 50,
  dueDate: null,
  createdAt: '',
  updatedAt: '',
  assigneeName: null,
  note: null,
  quotes: [],
  approvedQuoteId: null,
  approvedAmount: null,
  steps: [
    {
      key: 'olcu',
      order: 0,
      status: 'tamamlandi',
      data: { measuredAt: null, dimensions: '120x80', notes: 'Duvar egri' },
      savedAt: '2026-03-01T10:00:00.000Z',
      savedBy: 'Burak',
    },
    {
      key: 'teslimat',
      order: 1,
      status: 'bekliyor',
      data: null,
      savedAt: null,
      savedBy: null,
    },
  ],
  activity: [],
}

function renderWizard(order: WorkOrder = ORDER) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <WorkOrderStepWizard order={order} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('iş emri adım sihirbazı', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([
      { id: 'u1', name: 'Veli Şoför', role: 'sofor' },
    ])
  })

  it('tamamlanmamış ilk adımı açar', async () => {
    renderWizard()

    expect(await screen.findByLabelText('Şoför')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Kaydet ve tamamla' }),
    ).toBeInTheDocument()
  })

  it('geri dönünce kaydedilmiş adımın verisi dolu gelir', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(screen.getByRole('button', { name: /Geri/ }))

    expect(screen.getByLabelText('Not (opsiyonel)')).toHaveValue('Duvar egri')
    // Satir oncesi eski kayit ozet olarak korunur.
    expect(screen.getByText(/Eski kayıt özeti: 120x80/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /İleri/ })).toBeEnabled()
  })

  it('kaydedilmemiş değişiklik varken ileri gidilemez', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(screen.getByRole('button', { name: /Geri/ }))
    await user.type(screen.getByLabelText('Not (opsiyonel)'), ' revize')

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /İleri/ })).toBeDisabled(),
    )
    expect(screen.getByText(/sonraki adıma geçilemez/i)).toBeInTheDocument()
  })

  it('adım gövdesini sunucuya olduğu gibi gönderir', async () => {
    const user = userEvent.setup()
    vi.mocked(workOrdersService.saveStep).mockResolvedValue({
      ...ORDER,
      status: 'tamamlandi',
      progress: 100,
    })

    renderWizard()

    await screen.findByRole('option', { name: 'Veli Şoför' })
    await user.selectOptions(screen.getByLabelText('Şoför'), 'u1')
    await user.click(screen.getByRole('button', { name: 'Kaydet ve tamamla' }))

    await waitFor(() =>
      expect(workOrdersService.saveStep).toHaveBeenCalledWith(
        'wo1',
        'teslimat',
        {
          driverId: 'u1',
          notes: null,
        },
      ),
    )
  })

  it('sevkiyat adımında şoför ve not kaydeder', async () => {
    vi.mocked(workOrdersService.saveStep).mockResolvedValue(ORDER)
    const user = userEvent.setup()
    renderWizard()

    // Seçenekler async geliyor ve liste gelene kadar select disabled:
    // önce option'ı bekle, sonra seç.
    await screen.findByRole('option', { name: 'Veli Şoför' })
    await user.selectOptions(screen.getByLabelText('Şoför'), 'u1')
    await user.type(screen.getByLabelText('Sevkiyat notu'), 'yarın sabah çıkış')
    await user.click(screen.getByRole('button', { name: /Kaydet/ }))

    await waitFor(() =>
      expect(workOrdersService.saveStep).toHaveBeenCalledWith(
        'wo1',
        'teslimat',
        {
          driverId: 'u1',
          notes: 'yarın sabah çıkış',
        },
      ),
    )
  })

  it('şoför seçmeden sevkiyat adımı kaydedilir', async () => {
    vi.mocked(workOrdersService.saveStep).mockResolvedValue(ORDER)
    const user = userEvent.setup()
    renderWizard()

    await screen.findByRole('option', { name: 'Veli Şoför' })
    await user.click(screen.getByRole('button', { name: 'Kaydet ve tamamla' }))

    await waitFor(() =>
      expect(workOrdersService.saveStep).toHaveBeenCalledWith(
        'wo1',
        'teslimat',
        {
          driverId: null,
          notes: null,
        },
      ),
    )
  })
})
