import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SecurityPage } from '@/pages/SecurityPage'
import { authService } from '@/services/auth.service'

vi.mock('@/services/auth.service', () => ({
  authService: {
    listSessions: vi.fn(),
    revokeSession: vi.fn(),
    revokeOtherSessions: vi.fn(),
  },
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const SESSIONS = [
  {
    id: 's1',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36',
    ip: '10.0.0.1',
    createdAt: '2026-09-20T08:00:00Z',
    lastUsedAt: '2026-09-28T08:00:00Z',
    current: true,
  },
  {
    id: 's2',
    userAgent:
      'Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile Safari/537.36',
    ip: '10.0.0.2',
    createdAt: '2026-09-21T08:00:00Z',
    lastUsedAt: '2026-09-27T08:00:00Z',
    current: false,
  },
]

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SecurityPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('güvenlik sayfası', () => {
  it('açık cihazları anlaşılır adla listeler, mevcut olanı işaretler', async () => {
    vi.mocked(authService.listSessions).mockResolvedValue(SESSIONS)

    renderPage()

    const current = await screen.findByRole('listitem', {
      name: /Chrome · Windows/,
    })
    expect(within(current).getByText('Bu cihaz')).toBeInTheDocument()
    expect(
      within(current).queryByRole('button', { name: 'Çıkış yap' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('listitem', { name: /Chrome · Android/ }),
    ).toBeInTheDocument()
  })

  it('başka cihazdan çıkış yapar', async () => {
    vi.mocked(authService.listSessions).mockResolvedValue(SESSIONS)
    vi.mocked(authService.revokeSession).mockResolvedValue()

    renderPage()
    const user = userEvent.setup()
    const other = await screen.findByRole('listitem', {
      name: /Chrome · Android/,
    })
    await user.click(within(other).getByRole('button', { name: 'Çıkış yap' }))

    await waitFor(() =>
      expect(vi.mocked(authService.revokeSession).mock.calls[0]?.[0]).toBe(
        's2',
      ),
    )
  })

  it('tek cihaz varken diğer cihazlardan çık butonu görünmez', async () => {
    vi.mocked(authService.listSessions).mockResolvedValue([SESSIONS[0]])

    renderPage()

    await screen.findByText('Bu cihaz')
    expect(
      screen.queryByRole('button', { name: 'Diğer cihazlardan çık' }),
    ).not.toBeInTheDocument()
  })
})
