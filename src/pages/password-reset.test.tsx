import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { authService } from '@/services/auth.service'

vi.mock('@/services/auth.service', () => ({
  authService: { forgotPassword: vi.fn(), resetPassword: vi.fn() },
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/sifremi-unuttum" element={<ForgotPasswordPage />} />
          <Route path="/sifre-sifirla" element={<ResetPasswordPage />} />
          <Route path="/giris" element={<p>giriş ekranı</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('şifremi unuttum', () => {
  beforeEach(() => vi.clearAllMocks())

  it('e-postayı gönderir ve kayıtlı olup olmadığını belli etmeyen mesaj gösterir', async () => {
    vi.mocked(authService.forgotPassword).mockResolvedValue()
    renderAt('/sifremi-unuttum')
    const user = userEvent.setup()

    await user.type(
      screen.getByLabelText('E-posta veya cep telefonu'),
      'ali@ornek.com',
    )
    await user.click(
      screen.getByRole('button', { name: 'Sıfırlama bağlantısı gönder' }),
    )

    expect(authService.forgotPassword).toHaveBeenCalledWith('ali@ornek.com')
    expect(
      await screen.findByText(/kayıtlıysa.*bağlantısı gönderdik/i),
    ).toBeInTheDocument()
  })
})

describe('yeni şifre belirleme', () => {
  beforeEach(() => vi.clearAllMocks())

  const fill = async (password: string, confirm: string) => {
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Yeni şifre'), password)
    await user.type(screen.getByLabelText('Yeni şifre (tekrar)'), confirm)
    await user.click(screen.getByRole('button', { name: 'Şifreyi kaydet' }))
  }

  it('bağlantıdaki tokenla yeni şifreyi kaydeder ve girişe yönlendirir', async () => {
    vi.mocked(authService.resetPassword).mockResolvedValue()
    renderAt('/sifre-sifirla?token=abc123')

    await fill('YeniSifre77', 'YeniSifre77')

    await waitFor(() =>
      expect(authService.resetPassword).toHaveBeenCalledWith(
        'abc123',
        'YeniSifre77',
      ),
    )
    expect(await screen.findByText('giriş ekranı')).toBeInTheDocument()
  })

  it('eşleşmeyen şifreyi göndermez', async () => {
    renderAt('/sifre-sifirla?token=abc123')

    await fill('YeniSifre77', 'Baska9999')

    expect(await screen.findByText('Şifreler eşleşmiyor')).toBeInTheDocument()
    expect(authService.resetPassword).not.toHaveBeenCalled()
  })

  it('tokensız açılırsa yeni bağlantı istemeye yönlendirir', () => {
    renderAt('/sifre-sifirla')

    expect(screen.getByText(/bağlantı eksik/i)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Yeni bağlantı iste' }),
    ).toHaveAttribute('href', '/sifremi-unuttum')
  })

  it('süresi dolmuş bağlantıda sunucu mesajını gösterir', async () => {
    vi.mocked(authService.resetPassword).mockRejectedValue(
      new Error('Bağlantı geçersiz veya süresi dolmuş. Yeniden isteyin.'),
    )
    renderAt('/sifre-sifirla?token=eski')

    await fill('YeniSifre77', 'YeniSifre77')

    expect(await screen.findByRole('alert')).toHaveTextContent(/süresi dolmuş/)
  })
})
