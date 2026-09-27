import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  StepMemberSelect,
  type StepMemberSelectProps,
} from '@/components/work-orders/steps/StepMemberSelect'
import { workOrdersService } from '@/services/work-orders.service'

vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { listStepMembers: vi.fn(), createStepMember: vi.fn() },
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const auth = vi.hoisted(() => ({ role: 'owner' }))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: { user: { role: auth.role } } }),
}))

function renderSelect(props: Record<string, unknown> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  // Tekli/coklu ayrik birlesim: testler ikisini de ayni yardimciyla kurar.
  const merged = {
    stepKey: 'imalat',
    id: 'step-imalat-assignee',
    label: 'Usta',
    addLabel: 'Usta ekle',
    value: '',
    onChange: () => {},
    ...props,
  } as StepMemberSelectProps

  return render(
    <QueryClientProvider client={queryClient}>
      <StepMemberSelect {...merged} />
    </QueryClientProvider>,
  )
}

describe('adım ekip seçici', () => {
  beforeEach(() => {
    auth.role = 'owner'
  })

  it.each(['usta', 'sofor', 'teklif'])(
    '%s için yeni üye ekleme butonu gizlidir',
    async (role) => {
      auth.role = role
      vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([
        { id: 'u1', name: 'Ali Usta', role: 'usta' },
      ])

      renderSelect()

      expect(
        await screen.findByRole('option', { name: 'Ali Usta' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Usta ekle' }),
      ).not.toBeInTheDocument()
    },
  )

  it('owner için yeni üye ekleme butonu görünür', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([])

    renderSelect()

    expect(
      await screen.findByRole('button', { name: 'Usta ekle' }),
    ).toBeInTheDocument()
  })

  it('ekip üyelerini seçenek olarak listeler', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([
      { id: 'u1', name: 'Ali Usta', role: 'usta' },
    ])

    renderSelect()

    expect(
      await screen.findByRole('option', { name: 'Ali Usta' }),
    ).toBeInTheDocument()
    expect(workOrdersService.listStepMembers).toHaveBeenCalledWith('imalat')
  })

  it('liste boşsa uyarı gösterir', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([])

    renderSelect()

    await waitFor(() =>
      expect(screen.getByText(/ekip üyesi yok/i)).toBeInTheDocument(),
    )
  })

  it('kayıtlı kişi listede yoksa ismini seçenek olarak korur', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([
      { id: 'u1', name: 'Ali Usta', role: 'usta' },
    ])

    renderSelect({ value: 'u9', fallbackName: 'Ayrılan Usta' })

    expect(
      await screen.findByRole('option', { name: 'Ayrılan Usta' }),
    ).toBeInTheDocument()
  })

  it('çoklu seçimde onay kutularını listeler', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([
      { id: 'u1', name: 'Ali Usta', role: 'usta' },
      { id: 'u2', name: 'Ayşe Usta', role: 'usta' },
    ])

    renderSelect({
      multiple: true,
      value: ['u1'],
      onChange: () => {},
      fallbackNames: {},
    })

    expect(
      await screen.findByRole('checkbox', { name: 'Ali Usta' }),
    ).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Ayşe Usta' })).not.toBeChecked()
  })

  it('formdan üye ekleme diyaloğunu açar', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([])

    renderSelect()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Usta ekle' }))

    expect(screen.getByText(/ekibe eklenir/i)).toBeInTheDocument()
  })

  it('üye ekleme diyaloğu gönderildiğinde üst adım formunu tetiklemez', async () => {
    vi.mocked(workOrdersService.listStepMembers).mockResolvedValue([])
    vi.mocked(workOrdersService.createStepMember).mockResolvedValue({
      id: 'u-new',
      name: 'Yeni Usta',
      role: 'usta',
    })

    const onParentSubmit = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <form onSubmit={onParentSubmit}>
          <StepMemberSelect
            stepKey="imalat"
            id="step-imalat-assignee"
            label="Ustalar"
            addLabel="Usta ekle"
            multiple
            value={[]}
            onChange={() => {}}
            fallbackNames={{}}
          />
        </form>
      </QueryClientProvider>,
    )

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Usta ekle' }))
    await user.type(screen.getByLabelText('Ad soyad'), 'Yeni Usta')
    await user.type(screen.getByLabelText('E-posta'), 'yeni@ornek.com')
    await user.type(screen.getByLabelText('Telefon'), '5551112233')
    await user.type(screen.getByLabelText('Şifre'), 'Sifre123!')
    await user.click(screen.getByRole('button', { name: 'Üye ekle' }))

    await waitFor(() =>
      expect(workOrdersService.createStepMember).toHaveBeenCalled(),
    )
    expect(onParentSubmit).not.toHaveBeenCalled()
  })
})
