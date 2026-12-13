import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from '@/components/ui/pagination'

describe('Pagination', () => {
  it('tek sayfaya sigan listede hic gorunmez', () => {
    const { container } = render(
      <Pagination page={1} pageSize={25} total={12} onPageChange={vi.fn()} />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('gorunen aralik ve toplam kaydi yazar', () => {
    render(
      <Pagination page={2} pageSize={5} total={14} onPageChange={vi.fn()} />,
    )

    expect(screen.getByText('6–10')).toBeInTheDocument()
    expect(screen.getByText('14')).toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
  })

  it('son sayfada aralik toplami asmaz', () => {
    render(
      <Pagination page={3} pageSize={5} total={14} onPageChange={vi.fn()} />,
    )

    expect(screen.getByText('11–14')).toBeInTheDocument()
  })

  it('ilk sayfada onceki, son sayfada sonraki devre disidir', () => {
    const { unmount } = render(
      <Pagination page={1} pageSize={5} total={14} onPageChange={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: /önceki/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /sonraki/i })).toBeEnabled()
    unmount()

    render(
      <Pagination page={3} pageSize={5} total={14} onPageChange={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: /önceki/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /sonraki/i })).toBeDisabled()
  })

  it('sayfa degisimini bildirir', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        page={2}
        pageSize={5}
        total={14}
        onPageChange={onPageChange}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: /sonraki/i }))
    expect(onPageChange).toHaveBeenCalledWith(3)

    await userEvent.click(screen.getByRole('button', { name: /önceki/i }))
    expect(onPageChange).toHaveBeenCalledWith(1)
  })
})
