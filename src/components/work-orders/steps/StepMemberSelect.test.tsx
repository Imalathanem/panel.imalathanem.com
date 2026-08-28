import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StepMemberSelect } from '@/components/work-orders/steps/StepMemberSelect'
import { workOrdersService } from '@/services/work-orders.service'

vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { listStepMembers: vi.fn() },
}))

function renderSelect(
  props: Partial<Parameters<typeof StepMemberSelect>[0]> = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <StepMemberSelect
        stepKey="imalat"
        id="step-imalat-assignee"
        label="Usta"
        value=""
        onChange={() => {}}
        {...props}
      />
    </QueryClientProvider>,
  )
}

describe('adım ekip seçici', () => {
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
})
