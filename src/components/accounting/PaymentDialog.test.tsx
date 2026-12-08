import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PaymentDialog } from '@/components/accounting/PaymentDialog'
import { accountsService } from '@/services/accounts.service'
import { cashAccountsService } from '@/services/cash-accounts.service'
import { paymentsService } from '@/services/payments.service'

vi.mock('@/services/payments.service', () => ({
  paymentsService: { openInvoices: vi.fn(), create: vi.fn() },
}))
vi.mock('@/services/cash-accounts.service', () => ({
  cashAccountsService: { list: vi.fn() },
}))
vi.mock('@/services/accounts.service', () => ({
  accountsService: { getById: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const OPEN = [
  {
    id: 'b',
    number: 'B-2',
    issueDate: '2026-09-15',
    dueDate: '2026-10-15',
    payable: 20000,
    remaining: 20000,
    overdue: false,
  },
  {
    id: 'a',
    number: 'A-1',
    issueDate: '2026-08-15',
    dueDate: '2026-09-15',
    payable: 10000,
    remaining: 10000,
    overdue: true,
  },
]

function renderDialog(invoiceId?: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <PaymentDialog
        open
        onOpenChange={vi.fn()}
        direction="tahsilat"
        customer={{ id: 'c1', name: 'Ali' }}
        invoiceId={invoiceId}
      />
    </QueryClientProvider>,
  )
}

const allocInput = (number: string) =>
  screen.getByLabelText(`${number} için dağıtılan`)

describe('PaymentDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    vi.mocked(cashAccountsService.list).mockResolvedValue([
      {
        id: 'k1',
        kind: 'kasa',
        name: 'Kasa',
        currency: 'TRY',
        iban: null,
        balance: 0,
        archived: false,
        createdAt: '',
      },
      {
        id: 'b1',
        kind: 'banka',
        name: 'Ziraat',
        currency: 'TRY',
        iban: null,
        balance: 0,
        archived: false,
        createdAt: '',
      },
    ])
    vi.mocked(accountsService.getById).mockResolvedValue({
      id: 'c1',
      currency: 'TRY',
    } as never)
    vi.mocked(paymentsService.openInvoices).mockResolvedValue(OPEN)
    vi.mocked(paymentsService.create).mockResolvedValue({ id: 'p1' } as never)
  })

  it('hesaplar yuklenir, varsayilan ilk aktif hesap secili', async () => {
    renderDialog()
    await waitFor(() =>
      expect(screen.getByLabelText('Hesap')).toHaveValue('k1'),
    )
    expect(screen.getByLabelText('Yöntem')).toHaveValue('nakit')
  })

  it('tutar en eski vadeden dagitilir', async () => {
    renderDialog()
    await screen.findByLabelText('A-1 için dağıtılan')
    await userEvent.type(screen.getByLabelText('Tutar (TRY)'), '150')
    expect(allocInput('A-1')).toHaveValue(100)
    expect(allocInput('B-2')).toHaveValue(50)
    expect(screen.queryByText(/avans olarak/)).not.toBeInTheDocument()
  })

  it('fazla tutar avans uyarisi', async () => {
    renderDialog()
    await screen.findByLabelText('A-1 için dağıtılan')
    await userEvent.type(screen.getByLabelText('Tutar (TRY)'), '400')
    expect(
      screen.getByText(/100,00 avans olarak cari bakiyede kalır/),
    ).toBeInTheDocument()
  })

  it('dokunulmadiysa allocations null; elle degistiyse dizi gider', async () => {
    renderDialog()
    await screen.findByLabelText('A-1 için dağıtılan')
    await waitFor(() =>
      expect(screen.getByLabelText('Hesap')).toHaveValue('k1'),
    )
    await userEvent.type(screen.getByLabelText('Tutar (TRY)'), '150')
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(paymentsService.create).toHaveBeenCalled())
    expect(vi.mocked(paymentsService.create).mock.calls[0][0]).toMatchObject({
      amount: 15000,
      accountId: 'k1',
      method: 'nakit',
      allocations: null,
    })
  })

  it('elle degisen dagitim dizi olarak gider', async () => {
    renderDialog()
    await screen.findByLabelText('A-1 için dağıtılan')
    await waitFor(() =>
      expect(screen.getByLabelText('Hesap')).toHaveValue('k1'),
    )
    await userEvent.type(screen.getByLabelText('Tutar (TRY)'), '150')
    await userEvent.clear(allocInput('A-1'))
    await userEvent.clear(allocInput('B-2'))
    await userEvent.type(allocInput('B-2'), '150')
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(paymentsService.create).toHaveBeenCalled())
    expect(
      vi.mocked(paymentsService.create).mock.calls[0][0].allocations,
    ).toEqual([{ invoiceId: 'b', amount: 15000 }])
  })

  it('invoiceId verilince yalniz o fatura, kalan kadar tutar', async () => {
    renderDialog('b')
    await screen.findByLabelText('B-2 için dağıtılan')
    expect(
      screen.queryByLabelText('A-1 için dağıtılan'),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('Tutar (TRY)')).toHaveValue(200),
    )
    expect(allocInput('B-2')).toHaveValue(200)
  })
})
