import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AccountingTabs />
    </MemoryRouter>,
  )

describe('AccountingTabs', () => {
  it('dort sekme', () => {
    renderAt('/cari')
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Cariler',
      'Faturalar',
      'Tahsilat / Ödeme',
      'Kasa & Banka',
    ])
  })

  it('alt sayfada dogru sekme secili', () => {
    renderAt('/cari/faturalar/abc')
    expect(screen.getByRole('link', { name: 'Faturalar' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Cariler' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('cari detayinda Cariler secili', () => {
    renderAt('/cari/507f1f77bcf86cd799439011')
    expect(screen.getByRole('link', { name: 'Cariler' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
