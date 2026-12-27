import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvoiceFormPage } from '@/pages/InvoiceFormPage'
import { accountsService } from '@/services/accounts.service'
import { invoicesService } from '@/services/invoices.service'

vi.mock('@/services/invoices.service', () => ({
  invoicesService: {
    getById: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    issue: vi.fn(),
  },
}))
vi.mock('@/services/accounts.service', () => ({
  accountsService: { getById: vi.fn() },
}))
// Cari secici kendi aramasini yapar; burada sadece secili cari gosterilir.
vi.mock('@/components/customers/CustomerPicker', () => ({
  CustomerPicker: ({ value }: { value: { name: string } | null }) => (
    <div>{value?.name ?? 'cari yok'}</div>
  ),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

async function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/cari/faturalar/yeni?customerId=c1']}>
        <Routes>
          <Route path="/cari/faturalar/yeni" element={<InvoiceFormPage />} />
          <Route path="/cari/faturalar/:id" element={<p>detay sayfasi</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  // Form, adresteki carinin bilgisi gelince acilir.
  await screen.findByText('Ali')
}

async function fillLine() {
  await userEvent.type(screen.getByLabelText('Açıklama'), 'Mermer tezgah')
  const qty = screen.getByLabelText('Miktar')
  await userEvent.clear(qty)
  await userEvent.type(qty, '2')
  const price = screen.getByLabelText('Birim fiyat')
  await userEvent.clear(price)
  await userEvent.type(price, '1500')
}

describe('InvoiceFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(accountsService.getById).mockResolvedValue({
      id: 'c1',
      name: 'Ali',
      currency: 'TRY',
      paymentTermDays: null,
    } as never)
  })

  it('cari adini adresten degil kimlikle okur', async () => {
    await renderPage()
    expect(screen.getByText('Ali')).toBeInTheDocument()
    expect(accountsService.getById).toHaveBeenCalledWith('c1')
  })

  it('Gelismis anahtari iskonto alanini acar', async () => {
    await renderPage()
    expect(screen.queryByLabelText('İskonto %')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch'))
    expect(screen.getByLabelText('İskonto %')).toBeInTheDocument()
  })

  it('canli toplam: 2 x 1500 %20 KDV = 3.600,00', async () => {
    await renderPage()
    await fillLine()
    expect((await screen.findAllByText(/3\.600,00/)).length).toBeGreaterThan(0)
  })

  it('tevkifat kodu secilince tur TEVKIFAT olur', async () => {
    await renderPage()
    await userEvent.click(screen.getByRole('switch'))
    await userEvent.selectOptions(screen.getByLabelText('Tevkifat'), '601')
    await waitFor(() =>
      expect(screen.getByLabelText('Fatura türü')).toHaveValue('TEVKIFAT'),
    )
  })

  it('Taslak kaydet kurus degerleri gonderir', async () => {
    vi.mocked(invoicesService.create).mockResolvedValue({ id: 'i1' } as never)
    await renderPage()
    await fillLine()
    await userEvent.click(screen.getByRole('button', { name: 'Taslak kaydet' }))

    await waitFor(() => expect(invoicesService.create).toHaveBeenCalled())
    const payload = vi.mocked(invoicesService.create).mock.calls[0][0]
    expect(payload).toMatchObject({
      direction: 'satis',
      type: 'SATIS',
      customerId: 'c1',
      discountTotal: 0,
      lines: [
        {
          description: 'Mermer tezgah',
          quantity: 2,
          unitPrice: 150000,
          vatRate: 20,
        },
      ],
    })
    expect(await screen.findByText('detay sayfasi')).toBeInTheDocument()
  })

  it('Kes: kaydeder, keser, detaya gider', async () => {
    vi.mocked(invoicesService.create).mockResolvedValue({ id: 'i1' } as never)
    vi.mocked(invoicesService.issue).mockResolvedValue({ id: 'i1' } as never)
    await renderPage()
    await fillLine()
    await userEvent.click(screen.getByRole('button', { name: 'Kes' }))

    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Kes' }))

    await waitFor(() =>
      expect(invoicesService.issue).toHaveBeenCalledWith('i1'),
    )
    expect(invoicesService.create).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('detay sayfasi')).toBeInTheDocument()
  })
})
