import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MonthlyBars } from '@/components/reports/MonthlyBars'
import { StatusBreakdown } from '@/components/reports/StatusBreakdown'

describe('MonthlyBars', () => {
  it('veri yoksa bos durum yazar', () => {
    render(<MonthlyBars data={[]} label="test" />)
    expect(screen.getByText('Bu aralıkta kayıt yok.')).toBeInTheDocument()
  })

  it('ay etiketlerini Turkce kisaltir', () => {
    render(
      <MonthlyBars
        data={[
          { month: '2026-01', count: 3 },
          { month: '2026-08', count: 9 },
        ]}
        label="test"
      />,
    )

    expect(screen.getByText('Oca 26')).toBeInTheDocument()
    expect(screen.getByText('Ağu 26')).toBeInTheDocument()
  })

  it('deger etiketini yalnizca zirve ve son ayda gosterir', () => {
    render(
      <MonthlyBars
        data={[
          { month: '2026-01', count: 9 },
          { month: '2026-02', count: 4 },
          { month: '2026-03', count: 2 },
        ]}
        label="test"
      />,
    )

    // Zirve (9) ve son ay (2) etiketli; ortadaki 4 degil.
    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.queryByText('4')).not.toBeInTheDocument()
  })

  it('erisilebilir bir etiket tasir', () => {
    render(
      <MonthlyBars
        data={[{ month: '2026-01', count: 1 }]}
        label="Aylık hacim"
      />,
    )
    expect(screen.getByRole('img', { name: 'Aylık hacim' })).toBeInTheDocument()
  })
})

describe('StatusBreakdown', () => {
  it('tum sayaclar sifirsa bos durum yazar', () => {
    render(
      <StatusBreakdown
        rows={[
          { label: 'Bekliyor', count: 0, tone: 'wait' },
          { label: 'Üretimde', count: 0, tone: 'run' },
        ]}
      />,
    )

    expect(screen.getByText('Bu aralıkta kayıt yok.')).toBeInTheDocument()
  })

  it('yuzdeleri toplam uzerinden hesaplar', () => {
    render(
      <StatusBreakdown
        rows={[
          { label: 'Bekliyor', count: 3, tone: 'wait' },
          { label: 'Tamamlandı', count: 1, tone: 'ok' },
        ]}
      />,
    )

    expect(screen.getByText('%75')).toBeInTheDocument()
    expect(screen.getByText('%25')).toBeInTheDocument()
  })

  it('her satiri metin etiketiyle birlikte gosterir (renk tek basina kimlik degil)', () => {
    render(
      <StatusBreakdown
        rows={[{ label: 'Sevkiyatta', count: 2, tone: 'ship' }]}
      />,
    )

    expect(screen.getByText('Sevkiyatta')).toBeInTheDocument()
  })
})
