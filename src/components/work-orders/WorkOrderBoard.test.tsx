import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { WorkOrderBoard } from '@/components/work-orders/WorkOrderBoard'
import { workOrdersService } from '@/services/work-orders.service'
import type { WorkOrder } from '@/types/work-order.types'

vi.mock('@/services/work-orders.service', () => ({
  workOrdersService: { list: vi.fn() },
}))

function order(id: string, status: WorkOrder['status']): WorkOrder {
  return {
    id,
    code: `İE-${id}`,
    title: '',
    customerName: 'Test Mobilya',
    status,
    progress: 0,
    dueDate: null,
  } as WorkOrder
}

describe('WorkOrderBoard', () => {
  it('her durumu ayrı sütunda, kendi sayısıyla gösterir', async () => {
    vi.mocked(workOrdersService.list).mockImplementation(async (params) => ({
      items: params?.status === 'uretimde' ? [order('1', 'uretimde')] : [],
      total: params?.status === 'uretimde' ? 1 : 0,
      page: 1,
      pageSize: 50,
    }))

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <WorkOrderBoard sort="yeni" />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('İE-1')).toBeInTheDocument()
    expect(screen.getAllByRole('region')).toHaveLength(4)
    expect(screen.getAllByText('Bu aşamada iş emri yok.')).toHaveLength(3)
  })
})
