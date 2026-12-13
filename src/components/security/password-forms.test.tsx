import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ChangePasswordForm } from '@/components/security/ChangePasswordForm'
import { SetMemberPasswordDialog } from '@/components/team/SetMemberPasswordDialog'
import { authService } from '@/services/auth.service'
import { usersService } from '@/services/users.service'

vi.mock('@/services/auth.service', () => ({
  authService: { changePassword: vi.fn() },
}))

vi.mock('@/services/users.service', () => ({
  usersService: { setPassword: vi.fn() },
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function wrap(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  )
}

describe('şifre değiştirme formu', () => {
  beforeEach(() => vi.clearAllMocks())

  const fill = async (current: string, next: string, confirm: string) => {
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Mevcut şifre'), current)
    await user.type(screen.getByLabelText('Yeni şifre'), next)
    await user.type(screen.getByLabelText('Yeni şifre (tekrar)'), confirm)
    await user.click(screen.getByRole('button', { name: 'Şifreyi değiştir' }))
  }

  it('eşleşmeyen şifrede göndermez', async () => {
    wrap(<ChangePasswordForm />)

    await fill('Eski1234', 'YeniSifre99', 'Baska9999')

    expect(await screen.findByText('Şifreler eşleşmiyor')).toBeInTheDocument()
    expect(authService.changePassword).not.toHaveBeenCalled()
  })

  it('geçerli girişte sunucuya yalnızca iki şifreyi gönderir', async () => {
    vi.mocked(authService.changePassword).mockResolvedValue()
    wrap(<ChangePasswordForm />)

    await fill('Eski1234', 'YeniSifre99', 'YeniSifre99')

    await waitFor(() =>
      expect(vi.mocked(authService.changePassword).mock.calls[0]?.[0]).toEqual({
        currentPassword: 'Eski1234',
        newPassword: 'YeniSifre99',
      }),
    )
  })

  it('sunucu hatasını form içinde gösterir', async () => {
    vi.mocked(authService.changePassword).mockRejectedValue(
      new Error('Mevcut şifre hatalı'),
    )
    wrap(<ChangePasswordForm />)

    await fill('Yanlis123', 'YeniSifre99', 'YeniSifre99')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mevcut şifre hatalı',
    )
  })
})

describe('üyeye şifre verme', () => {
  beforeEach(() => vi.clearAllMocks())

  it('seçilen üyeye yeni şifreyi gönderir', async () => {
    vi.mocked(usersService.setPassword).mockResolvedValue()
    const onOpenChange = vi.fn()
    wrap(
      <SetMemberPasswordDialog
        member={{ id: 'u7', name: 'Veli Usta' }}
        onOpenChange={onOpenChange}
      />,
    )

    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Yeni şifre'), 'YeniUsta77')
    await user.click(screen.getByRole('button', { name: 'Şifreyi kaydet' }))

    await waitFor(() =>
      expect(usersService.setPassword).toHaveBeenCalledWith('u7', 'YeniUsta77'),
    )
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('zayıf şifreyi reddeder', async () => {
    wrap(
      <SetMemberPasswordDialog
        member={{ id: 'u7', name: 'Veli Usta' }}
        onOpenChange={vi.fn()}
      />,
    )

    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Yeni şifre'), 'kisa')
    await user.click(screen.getByRole('button', { name: 'Şifreyi kaydet' }))

    expect(
      await screen.findByText('Şifre en az 8 karakter olmalıdır'),
    ).toBeInTheDocument()
    expect(usersService.setPassword).not.toHaveBeenCalled()
  })
})
