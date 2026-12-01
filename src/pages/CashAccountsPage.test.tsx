import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CashAccountDetailPage } from '@/pages/CashAccountDetailPage'
import { CashAccountsPage } from '@/pages/CashAccountsPage'
import { cashAccountsService } from '@/services/cash-accounts.service'
import type { CashAccount } from '@/types/cash.types'

vi.mock('@/services/cash-accounts.service', () => ({
  cashAccountsService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    movements: vi.fn(),
    transfer: vi.fn(),
  },
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const acc = (
  id: string,
  name: string,
  balance: number,
  extra: Partial<CashAccount> = {},
): CashAccount => ({
  id,
  kind: 'kasa',
  name,
  currency: 'TRY',
  iban: null,
  balance,
  archived: false,
  createdAt: '',
  ...extra,
})

function renderAt(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/cari/kasa" element={<CashAccountsPage />} />
          <Route path="/cari/kasa/:id" element={<CashAccountDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Kasa & Banka', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(cashAccountsService.list).mockResolvedValue([
      acc('k1', 'Kasa', 125050),
      acc('b1', 'Ziraat', 500000, { kind: 'banka' }),
      acc('e1', 'Euro kasa', 1000, { currency: 'EUR' }),
    ])
    vi.mocked(cashAccountsService.movements).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    } as never)
  })

  it('hesap kartlari ve para birimine gore toplam', async () => {
    renderAt('/cari/kasa')
    expect(await screen.findByText('Ziraat')).toBeInTheDocument()
    expect(screen.getByText(/6\.250,50/)).toBeInTheDocument()
  })

  it('yeni hesap: acilis bakiyesi kurus gider', async () => {
    vi.mocked(cashAccountsService.create).mockResolvedValue(
      acc('n1', 'Yeni', 100000),
    )
    renderAt('/cari/kasa')
    await screen.findByText('Ziraat')
    await userEvent.click(screen.getByRole('button', { name: /Yeni hesap/ }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Ad'), 'Cep kasa')
    await userEvent.type(
      within(dialog).getByLabelText('Açılış bakiyesi (TRY)'),
      '1000',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Kaydet' }),
    )
    await waitFor(() =>
      expect(cashAccountsService.create).toHaveBeenCalledWith({
        kind: 'kasa',
        name: 'Cep kasa',
        currency: 'TRY',
        iban: null,
        openingBalance: 100000,
      }),
    )
  })

  it('virman: ayni hesap ve farkli para birimi giris listesinde yok', async () => {
    renderAt('/cari/kasa')
    await screen.findByText('Ziraat')
    await userEvent.click(screen.getByRole('button', { name: 'Virman' }))
    const dialog = await screen.findByRole('dialog')
    const to = within(dialog).getByLabelText('Giriş hesabı')
    const options = within(to)
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(options).toEqual(['Ziraat (TRY)'])
  })

  it('bakiyesi olan hesapta Arsivle pasif', async () => {
    renderAt('/cari/kasa/k1')
    expect(
      await screen.findByRole('button', { name: 'Arşivle' }),
    ).toBeDisabled()
  })
})
