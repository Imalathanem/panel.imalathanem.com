import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { QuoteManagement } from '@/components/work-orders/QuoteManagement'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: {
    addQuote: vi.fn(),
    decideQuote: vi.fn(),
    deleteQuote: vi.fn(),
  },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: { user: { role: 'owner' } } }),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ORDER: WorkOrder = {
  id: 'wo1',
  code: 'İE-2026-0001',
  title: 'Mutfak',
  customerId: null,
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
      data: {
        lines: [
          {
            productId: 'p1',
            productName: 'MDF Kapak',
            unit: 'metrekare',
            width: 2,
            length: 1.5,
            quantity: null,
            unitPrice: 1000,
            lineTotal: 3000,
          },
        ],
      },
      savedAt: null,
      savedBy: null,
    },
    {
      key: 'teklif',
      order: 1,
      status: 'bekliyor',
      data: null,
      savedAt: null,
      savedBy: null,
    },
  ],
  activity: [],
}

function renderQuotes(order: WorkOrder = ORDER) {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <QuoteManagement order={order} canManage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('teklif hazırlama', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(workOrdersService.addQuote).mockResolvedValue(ORDER)
  })

  it('ölçü satırlarıyla dolu açılır ve kalemli teklif gönderir', async () => {
    const user = userEvent.setup()
    renderQuotes()

    await user.click(screen.getByRole('button', { name: /Teklif hazırla/ }))

    expect(screen.getAllByText('MDF Kapak').length).toBeGreaterThan(0)
    // 3 m² × 1.000 TL + %20 KDV
    expect(screen.getByText(/3\.600,00/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('İskonto (TL, opsiyonel)'), '500')
    await user.click(screen.getByRole('button', { name: 'Teklifi kaydet' }))

    await waitFor(() =>
      expect(workOrdersService.addQuote).toHaveBeenCalledWith(
        'wo1',
        expect.objectContaining({
          lines: [
            expect.objectContaining({
              productName: 'MDF Kapak',
              width: 2,
              length: 1.5,
              unitPrice: 1000,
            }),
          ],
          discountType: 'tutar',
          discountValue: 500,
          vatRate: 20,
        }),
      ),
    )
  })

  it('genel iskontoyu yüzde olarak gönderir', async () => {
    const user = userEvent.setup()
    renderQuotes()

    await user.click(screen.getByRole('button', { name: /Teklif hazırla/ }))
    await user.selectOptions(screen.getByLabelText('Genel iskonto'), 'yuzde')
    await user.type(screen.getByLabelText('İskonto (%, opsiyonel)'), '10')
    // 3.000 − %10 = 2.700 + %20 KDV
    expect(screen.getByText(/3\.240,00/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Teklifi kaydet' }))

    await waitFor(() =>
      expect(workOrdersService.addQuote).toHaveBeenCalledWith(
        'wo1',
        expect.objectContaining({ discountType: 'yuzde', discountValue: 10 }),
      ),
    )
  })

  it('ölçü yoksa tek tutarla gönderir', async () => {
    const user = userEvent.setup()
    renderQuotes({ ...ORDER, steps: [] })

    await user.click(screen.getByRole('button', { name: /Teklif hazırla/ }))
    await user.type(screen.getByLabelText('Tutar (TL, KDV hariç)'), '2500')
    await user.selectOptions(screen.getByLabelText('KDV'), '0')
    await user.click(screen.getByRole('button', { name: 'Teklifi kaydet' }))

    await waitFor(() =>
      expect(workOrdersService.addQuote).toHaveBeenCalledWith(
        'wo1',
        expect.objectContaining({ amount: 2500, discount: 0, vatRate: 0 }),
      ),
    )
    const payload = vi.mocked(workOrdersService.addQuote).mock.calls[0][1]
    expect(payload).not.toHaveProperty('lines')
  })

  it('serbest kalem başlık ve fiyatla productId olmadan gönderilir', async () => {
    const user = userEvent.setup()
    renderQuotes()

    await user.click(screen.getByRole('button', { name: /Teklif hazırla/ }))
    await user.click(screen.getByRole('button', { name: 'Serbest' }))

    // Başlık boşken kayıt engellenir.
    await user.click(screen.getByRole('button', { name: 'Teklifi kaydet' }))
    expect(await screen.findByText('Başlık girin')).toBeInTheDocument()
    expect(workOrdersService.addQuote).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Başlık'), 'Montaj işçiliği')
    await user.clear(screen.getByLabelText('Adet'))
    await user.type(screen.getByLabelText('Adet'), '2')
    await user.type(screen.getByLabelText(/Birim fiyat/), '750')
    await user.click(screen.getByRole('button', { name: 'Teklifi kaydet' }))

    await waitFor(() =>
      expect(workOrdersService.addQuote).toHaveBeenCalledWith(
        'wo1',
        expect.objectContaining({
          lines: [
            expect.objectContaining({
              productId: null,
              productName: 'Montaj işçiliği',
              unit: 'adet',
              quantity: 2,
              unitPrice: 750,
            }),
          ],
        }),
      ),
    )
  })
})
