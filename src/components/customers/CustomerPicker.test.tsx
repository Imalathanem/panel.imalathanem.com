import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CustomerPicker } from '@/components/customers/CustomerPicker'
import { accountsService } from '@/services/accounts.service'
import type { AccountParty } from '@/types/account.types'

vi.mock('@/services/accounts.service', () => ({
  accountsService: {
    list: vi.fn(),
    create: vi.fn(),
  },
}))

function makeCustomer(overrides: Partial<AccountParty> = {}): AccountParty {
  return {
    id: 'c1',
    code: 'CR-0001',
    name: 'Test Mobilya',
    type: 'musteri',
    phone: '05551110000',
    city: 'Ankara',
    address: '',
    taxNumber: '',
    taxOffice: '',
    district: '',
    email: '',
    paymentTermDays: null,
    balance: 0,
    currency: 'TRY',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    note: null,
    transactions: [],
    ...overrides,
  }
}

function renderPicker(node: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>,
  )
}

describe('CustomerPicker', () => {
  beforeEach(() => {
    vi.mocked(accountsService.list).mockResolvedValue({
      items: [makeCustomer()],
      total: 1,
      page: 1,
      pageSize: 8,
    })
  })

  it('yalnizca musteri tipini sorgular', async () => {
    renderPicker(<CustomerPicker value={null} onChange={vi.fn()} />)

    await userEvent.click(screen.getByRole('textbox'))

    await waitFor(() => {
      expect(accountsService.list).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'musteri' }),
      )
    })
  })

  it('secilen musteriyi id ve adiyla bildirir', async () => {
    const onChange = vi.fn()
    renderPicker(<CustomerPicker value={null} onChange={onChange} />)

    await userEvent.click(screen.getByRole('textbox'))
    const option = await screen.findByRole('button', { name: /Test Mobilya/ })
    await userEvent.click(option)

    expect(onChange).toHaveBeenCalledWith({ id: 'c1', name: 'Test Mobilya' })
  })

  it('eslesme yoksa yeni musteri secenegi arama metnini tasir', async () => {
    vi.mocked(accountsService.list).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 8,
    })

    renderPicker(<CustomerPicker value={null} onChange={vi.fn()} />)

    const input = screen.getByRole('textbox')
    await userEvent.type(input, 'Yılmaz')

    expect(await screen.findByText('Eşleşen müşteri yok.')).toBeInTheDocument()
    expect(
      await screen.findByText(/“Yılmaz” adıyla yeni müşteri/),
    ).toBeInTheDocument()
  })

  it('secili musteride temizleme butonu gosterir', async () => {
    const onChange = vi.fn()
    renderPicker(
      <CustomerPicker
        value={{ id: 'c1', name: 'Test Mobilya' }}
        onChange={onChange}
      />,
    )

    expect(screen.getByText('Test Mobilya')).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Müşteri seçimini temizle' }),
    )
    expect(onChange).toHaveBeenCalledWith(null)
  })
})
