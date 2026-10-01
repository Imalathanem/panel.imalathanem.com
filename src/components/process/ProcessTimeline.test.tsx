import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProcessTimeline } from '@/components/process/ProcessTimeline'
import type { WorkOrder } from '@/types/work-order.types'

const BASE: WorkOrder = {
  id: 'wo1',
  code: 'İE-2026-0001',
  title: 'Test işi',
  customerId: null,
  customerName: 'Test Mobilya',
  productId: null,
  productName: '',
  quantity: null,
  unit: null,
  status: 'sevkiyatta',
  progress: 60,
  dueDate: null,
  createdAt: '',
  updatedAt: '',
  assigneeName: 'Ali Usta',
  note: null,
  quotes: [],
  approvedQuoteId: null,
  approvedAmount: null,
  steps: [],
  activity: [],
}

function orderWith(steps: WorkOrder['steps']): WorkOrder {
  return { ...BASE, steps }
}

describe('süreç timeline', () => {
  it('tamamlanan adımın detayını gösterir', () => {
    render(
      <ProcessTimeline
        order={orderWith([
          {
            key: 'imalat',
            order: 0,
            status: 'tamamlandi',
            data: {
              assigneeId: 'u1',
              assigneeName: 'Ali Usta',
              notes: 'kapaklar hazır',
            },
            savedAt: '2026-03-01T10:00:00.000Z',
            savedBy: 'Burak',
          },
        ])}
      />,
    )

    expect(screen.getByText('Üretim')).toBeInTheDocument()
    expect(screen.getByText('Ali Usta')).toBeInTheDocument()
    expect(screen.getByText('kapaklar hazır')).toBeInTheDocument()
    expect(screen.getByText(/Burak/)).toBeInTheDocument()
    expect(screen.getByText('Adım geçmişi')).toBeInTheDocument()
  })

  it('birden fazla ustayı virgülle gösterir', () => {
    render(
      <ProcessTimeline
        order={orderWith([
          {
            key: 'imalat',
            order: 0,
            status: 'tamamlandi',
            data: {
              assignees: [
                { id: 'u1', name: 'Ali Usta' },
                { id: 'u2', name: 'Ayşe Usta' },
              ],
              assigneeId: 'u1',
              assigneeName: 'Ali Usta',
              notes: null,
            },
            savedAt: '2026-03-01T10:00:00.000Z',
            savedBy: 'Burak',
          },
        ])}
      />,
    )

    expect(screen.getByText('Ali Usta, Ayşe Usta')).toBeInTheDocument()
  })

  it('tamamlanmamış adımı çizmez', () => {
    render(
      <ProcessTimeline
        order={orderWith([
          {
            key: 'montaj',
            order: 0,
            status: 'bekliyor',
            data: null,
            savedAt: null,
            savedBy: null,
          },
        ])}
      />,
    )

    expect(screen.queryByText('Montaj')).not.toBeInTheDocument()
  })

  it('eski kayıtların alanlarını da gösterir', () => {
    render(
      <ProcessTimeline
        order={orderWith([
          {
            key: 'teslimat',
            order: 0,
            status: 'tamamlandi',
            data: {
              address: 'Eski Mah. No:3',
              driverName: 'Veli Şoför',
              deliveredAt: '2026-03-02T09:00:00.000Z',
            },
            savedAt: '2026-03-02T09:05:00.000Z',
            savedBy: 'Burak',
          },
        ])}
      />,
    )

    expect(screen.getByText('Eski Mah. No:3')).toBeInTheDocument()
    expect(screen.getByText('Veli Şoför')).toBeInTheDocument()
  })

  it('onaylı teklifi teklif adımının detayı olarak gösterir', () => {
    render(
      <ProcessTimeline
        order={{
          ...orderWith([
            {
              key: 'teklif',
              order: 0,
              status: 'tamamlandi',
              data: {},
              savedAt: '2026-02-20T08:00:00.000Z',
              savedBy: 'Burak',
            },
          ]),
          approvedQuoteId: 'q1',
          quotes: [
            {
              id: 'q1',
              no: 1,
              title: 'Mutfak dolabı',
              lines: [],
              subtotal: 45000,
              discount: 0,
              vatRate: 0,
              vatAmount: 0,
              amount: 45000,
              validUntil: null,
              note: null,
              status: 'onaylandi',
              createdAt: '',
              createdBy: 'Burak',
              decidedAt: null,
              decidedBy: null,
            },
          ],
        }}
      />,
    )

    expect(screen.getByText('Mutfak dolabı')).toBeInTheDocument()
  })

  it('tamamlanan adım yoksa hiçbir şey çizmez', () => {
    const { container } = render(<ProcessTimeline order={orderWith([])} />)

    expect(container.firstChild).toBeNull()
  })

  it('müşteri onayı false olan eski montaj kaydında Hayır gösterir', () => {
    render(
      <ProcessTimeline
        order={orderWith([
          {
            key: 'montaj',
            order: 0,
            status: 'tamamlandi',
            data: { customerApproved: false },
            savedAt: '2026-03-03T11:00:00.000Z',
            savedBy: 'Burak',
          },
        ])}
      />,
    )

    expect(screen.getByText('Müşteri onayı')).toBeInTheDocument()
    expect(screen.getByText('Hayır')).toBeInTheDocument()
  })
})
