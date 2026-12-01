import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepLoad } from '@/components/reports/StepLoad'
import { WeeklyFlowBars } from '@/components/reports/WeeklyFlowBars'
import { describeDue } from '@/lib/work-order'

describe('describeDue', () => {
  const now = new Date('2026-09-30T10:00:00')

  it('takvim gunune gore gecikme ve kalan gunu yazar', () => {
    expect(describeDue('2026-09-27T15:00:00', now)).toBe('3 gün gecikti')
    expect(describeDue('2026-09-30T23:00:00', now)).toBe('Bugün')
    expect(describeDue('2026-10-01T08:00:00', now)).toBe('Yarın')
    expect(describeDue('2026-10-04T08:00:00', now)).toBe('4 gün kaldı')
  })
})

describe('WeeklyFlowBars', () => {
  it('hareket yoksa bos durum yazar', () => {
    render(
      <WeeklyFlowBars
        data={[{ weekStart: '2026-09-28', created: 0, completed: 0 }]}
      />,
    )
    expect(screen.getByText('Son haftalarda hareket yok.')).toBeInTheDocument()
  })

  it('lejanti ve bu haftanin degerlerini gosterir', () => {
    render(
      <WeeklyFlowBars
        data={[
          { weekStart: '2026-09-21', created: 4, completed: 1 },
          { weekStart: '2026-09-28', created: 7, completed: 3 },
        ]}
      />,
    )

    expect(screen.getByText('Açılan')).toBeInTheDocument()
    expect(screen.getByText('Tamamlanan')).toBeInTheDocument()
    expect(screen.getByText('Bu hafta')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    // Onceki haftanin degeri yalnizca ipucunda.
    expect(screen.queryByText('4')).not.toBeInTheDocument()
  })
})

describe('StepLoad', () => {
  it('organizasyonun adim sirasini izler, eksik adimi 0 sayar', () => {
    render(
      <StepLoad
        steps={['olcu', 'imalat']}
        counts={[{ key: 'imalat', count: 2 }]}
      />,
    )

    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Ölçü')
    expect(items[0]).toHaveTextContent('0 iş')
    expect(items[1]).toHaveTextContent('2 iş')
  })
})
