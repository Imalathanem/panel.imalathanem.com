import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegisterPage } from '@/pages/RegisterPage'
import { authService } from '@/services/auth.service'

vi.mock('@/services/auth.service', () => ({
  authService: { register: vi.fn() },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ setProfile: vi.fn() }),
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function fillForm() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('İmalathane adı'), 'Test Atölye')
  await user.type(screen.getByLabelText('Ad soyad'), 'Ali Usta')
  await user.type(screen.getByLabelText('E-posta'), 'ali@ornek.com')
  await user.type(screen.getByLabelText('Telefon'), '5551112233')
  await user.type(screen.getByLabelText('Şifre'), 'Sifre1234')
  await user.type(screen.getByLabelText('Şifre tekrar'), 'Sifre1234')
  return user
}

describe('kayıt sayfası', () => {
  beforeEach(() => vi.clearAllMocks())

  it('KVKK ve koşullar onaylanmadan kayıt göndermez', async () => {
    renderPage()
    const user = await fillForm()

    await user.click(screen.getByRole('button', { name: 'Kayıt ol' }))

    expect(
      await screen.findByText(/koşullarını ve KVKK aydınlatma metnini/),
    ).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('onayla kayıt gönderir', async () => {
    vi.mocked(authService.register).mockResolvedValue({
      user: {} as never,
      organization: {} as never,
      accessToken: 't',
    })
    renderPage()
    const user = await fillForm()

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Kayıt ol' }))

    await waitFor(() =>
      expect(vi.mocked(authService.register).mock.calls[0]?.[0]).toMatchObject({
        email: 'ali@ornek.com',
        acceptTerms: true,
      }),
    )
  })

  it('metinlere bağlantı verir', () => {
    renderPage()

    expect(
      screen.getByRole('link', { name: 'KVKK Aydınlatma Metni' }),
    ).toHaveAttribute('href', expect.stringMatching(/\/kvkk$/))
    expect(
      screen.getByRole('link', { name: 'Kullanım Koşulları' }),
    ).toHaveAttribute('href', expect.stringMatching(/\/kullanim-kosullari$/))
  })
})
