import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AccountDetailPage } from '@/pages/AccountDetailPage'
import { accountsService } from '@/services/accounts.service'
import { cashAccountsService } from '@/services/cash-accounts.service'
import { invoicesService } from '@/services/invoices.service'
import { paymentsService } from '@/services/payments.service'
import { workOrdersService } from '@/services/work-orders.service'

vi.mock('@/services/accounts.service', () => ({
  accountsService: { getById: vi.fn(), remove: vi.fn() },
}))
vi.mock('@/services/invoices.service', () => ({
  invoicesService: { list: vi.fn() },
}))
vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { list: vi.fn() },
}))
vi.mock('@/services/cash-accounts.service', () => ({
  cashAccountsService: { list: vi.fn() },
}))
vi.mock('@/services/payments.service', () => ({
  paymentsService: { openInvoices: vi.fn(), create: vi.fn() },
}))
// Dosya ve denetim bolumleri kendi sorgularini yapar; burada konu disi.
vi.mock('@/components/files/FileAttachments', () => ({
  FileAttachments: () => null,
}))
vi.mock('@/components/audit/EntityAuditTrail', () => ({
  EntityAuditTrail: () => null,
}))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: { user: { role: 'owner' } } }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const invoice = (id: string, extra: object) => ({
  id,
  number: `IMA${id}`,
  status: 'kesildi',
  direction: 'satis',
  currency: 'TRY',
  remaining: 50000,
  paymentStatus: 'kismi',
  overdue: false,
  dueDate: null,
  totals: { payable: 100000 },
  ...extra,
})

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/cari/c1']}>
        <Routes>
          <Route path="/cari/:id" element={<AccountDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AccountDetailPage muhasebe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(accountsService.getById).mockResolvedValue({
      id: 'c1',
      code: 'C-001',
      name: 'Ali Mermer',
      type: 'musteri',
      currency: 'TRY',
      phone: '',
      city: '',
      address: '',
      taxNumber: '',
      taxOffice: '',
      district: '',
      email: '',
      paymentTermDays: null,
      balance: 0,
      createdAt: '',
      updatedAt: '',
      note: null,
      transactions: [],
    })
    vi.mocked(workOrdersService.list).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    } as never)
    vi.mocked(invoicesService.list).mockResolvedValue({
      items: [
        invoice('1', {}),
        invoice('2', { remaining: 0, paymentStatus: 'odendi' }),
        invoice('3', { status: 'taslak', number: null }),
      ],
      page: 1,
      pageSize: 50,
      total: 3,
    } as never)
    vi.mocked(cashAccountsService.list).mockResolvedValue([])
    vi.mocked(paymentsService.openInvoices).mockResolvedValue([])
  })

  it('yalniz kesilmis ve kalani olan faturalar acik listede', async () => {
    renderPage()
    expect(await screen.findByText('IMA1')).toBeInTheDocument()
    expect(screen.queryByText('IMA2')).not.toBeInTheDocument()
    expect(screen.queryByText('Taslak')).not.toBeInTheDocument()
  })

  it('Tahsilat al diyalogu cari secili acilir', async () => {
    renderPage()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Tahsilat al' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Ali Mermer')).toBeInTheDocument()
  })

  it('Elle duzeltme turlerinde Fatura yok', async () => {
    renderPage()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Elle düzeltme' }),
    )
    const dialog = await screen.findByRole('dialog')
    const options = within(within(dialog).getByLabelText('Tür'))
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(options).not.toContain('Fatura')
    expect(options).toHaveLength(2)
  })
})
