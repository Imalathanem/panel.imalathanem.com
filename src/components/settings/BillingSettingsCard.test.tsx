import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BillingSettingsCard } from '@/components/settings/BillingSettingsCard'
import { organizationsService } from '@/services/organizations.service'

vi.mock('@/services/organizations.service', () => ({
  organizationsService: { updateBilling: vi.fn() },
}))

let role = 'owner'
const setProfile = vi.fn()
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    profile: {
      user: { role },
      organization: { id: 'o1', name: 'Usta', billing: null },
    },
    setProfile,
  }),
}))

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <BillingSettingsCard />
    </QueryClientProvider>,
  )
}

describe('BillingSettingsCard', () => {
  beforeEach(() => {
    role = 'owner'
    vi.mocked(organizationsService.updateBilling).mockReset()
  })

  it('owner degilse hic gorunmez', () => {
    role = 'teklif'
    const { container } = renderCard()
    expect(container).toBeEmptyDOMElement()
  })

  it('bos formda zorunlu alan hatalari', async () => {
    renderCard()
    await userEvent.type(screen.getByLabelText('İl'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    expect(
      await screen.findByText('Unvan en az 2 karakter olmalı'),
    ).toBeInTheDocument()
    expect(organizationsService.updateBilling).not.toHaveBeenCalled()
  })

  it('gecerli formda billing gider; bos IBAN null olur', async () => {
    vi.mocked(organizationsService.updateBilling).mockResolvedValue({
      id: 'o1',
      billing: null,
    } as never)
    renderCard()

    await userEvent.type(screen.getByLabelText('Unvan'), 'Usta Metal Ltd.')
    await userEvent.type(screen.getByLabelText('VKN / TCKN'), '1234567890')
    await userEvent.type(screen.getByLabelText('Vergi dairesi'), 'İkitelli')
    await userEvent.type(screen.getByLabelText('Adres'), 'Demirciler Sitesi')
    await userEvent.type(screen.getByLabelText('İl'), 'İstanbul')
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() =>
      expect(organizationsService.updateBilling).toHaveBeenCalledWith({
        legalName: 'Usta Metal Ltd.',
        taxNumber: '1234567890',
        taxOffice: 'İkitelli',
        address: 'Demirciler Sitesi',
        district: '',
        city: 'İstanbul',
        phone: '',
        email: '',
        iban: null,
        invoiceSeries: 'IMA',
      }),
    )
  })
})
