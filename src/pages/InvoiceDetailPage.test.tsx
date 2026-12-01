import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoiceDetailPage } from '@/pages/InvoiceDetailPage'
import { invoicesService } from '@/services/invoices.service'
import { paymentsService } from '@/services/payments.service'
import type { Invoice } from '@/types/invoice.types'

vi.mock('@/services/invoices.service', () => ({
  invoicesService: {
    getById: vi.fn(),
    issue: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
  },
}))
vi.mock('@/services/payments.service', () => ({
  paymentsService: { list: vi.fn() },
}))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    profile: {
      user: { role: 'owner' },
      organization: { id: 'o1', name: 'Usta', billing: null },
    },
  }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'i1',
    direction: 'satis',
    type: 'SATIS',
    documentKind: 'ic',
    status: 'kesildi',
    number: 'IMA2026000000001',
    customerId: 'c1',
    party: {
      name: 'Ali Mermer',
      taxNumber: '',
      taxOffice: '',
      address: '',
      district: '',
      city: '',
      email: '',
    },
    issueDate: '2026-11-01T00:00:00.000Z',
    dueDate: null,
    currency: 'TRY',
    exchangeRate: null,
    lines: [],
    discountTotal: 0,
    totals: {
      lineExtension: 100000,
      discount: 0,
      taxBase: 100000,
      vatByRate: [],
      vat: 0,
      withholding: 0,
      payable: 100000,
    },
    paidAmount: 0,
    remaining: 100000,
    paymentStatus: 'odenmedi',
    overdue: false,
    workOrderId: null,
    quoteId: null,
    refInvoiceId: null,
    note: null,
    issuedAt: null,
    cancelledAt: null,
    createdBy: 'u1',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/cari/faturalar/i1']}>
        <Routes>
          <Route path="/cari/faturalar/:id" element={<InvoiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('InvoiceDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(paymentsService.list).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 100,
      total: 0,
    } as never)
  })

  it('taslakta Duzenle ve Sil var, Iptal yok', async () => {
    vi.mocked(invoicesService.getById).mockResolvedValue(
      makeInvoice({ status: 'taslak', number: null }),
    )
    renderPage()
    expect(
      await screen.findByRole('button', { name: /Düzenle/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sil/ })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'İptal' }),
    ).not.toBeInTheDocument()
  })

  it('kesilmiste Tahsilat al ve Iptal var; odenmisse Tahsilat al yok', async () => {
    vi.mocked(invoicesService.getById).mockResolvedValue(makeInvoice())
    const first = renderPage()
    expect(
      await screen.findByRole('button', { name: 'Tahsilat al' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'İptal' })).toBeInTheDocument()
    first.unmount()

    vi.mocked(invoicesService.getById).mockResolvedValue(
      makeInvoice({
        paidAmount: 100000,
        remaining: 0,
        paymentStatus: 'odendi',
      }),
    )
    renderPage()
    expect(
      await screen.findByRole('button', { name: 'İptal' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Tahsilat al' }),
    ).not.toBeInTheDocument()
  })

  it('iptal onayi cancel cagirir, durum Iptal olur', async () => {
    vi.mocked(invoicesService.getById).mockResolvedValue(makeInvoice())
    vi.mocked(invoicesService.cancel).mockResolvedValue(
      makeInvoice({ status: 'iptal' }),
    )
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'İptal' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'İptal et' }),
    )

    await waitFor(() =>
      expect(invoicesService.cancel).toHaveBeenCalledWith('i1'),
    )
    expect(await screen.findByText('İptal')).toBeInTheDocument()
  })

  it('kalan tutar gorunur', async () => {
    vi.mocked(invoicesService.getById).mockResolvedValue(makeInvoice())
    renderPage()
    const kalan = await screen.findByText('Kalan')
    expect(kalan.parentElement).toHaveTextContent(/Kalan₺1\.000,00/)
  })
})
