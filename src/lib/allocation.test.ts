import { describe, expect, it } from 'vitest'
import { autoAllocate } from '@/lib/allocation'
import type { OpenInvoice } from '@/types/payment.types'

const inv = (
  id: string,
  remaining: number,
  due: string | null,
  issue: string,
): OpenInvoice => ({
  id,
  number: null,
  remaining,
  payable: remaining,
  overdue: false,
  dueDate: due,
  issueDate: issue,
})

describe('autoAllocate', () => {
  it('en eski vadeden baslar, kismi kapatir', () => {
    const result = autoAllocate(15000, [
      inv('b', 10000, '2026-11-01', '2026-10-01'),
      inv('a', 10000, '2026-10-15', '2026-09-15'),
    ])
    expect(result).toEqual([
      { invoiceId: 'a', amount: 10000 },
      { invoiceId: 'b', amount: 5000 },
    ])
  })

  it('vadesizler vadelilerden sonra, kendi aralarinda fatura tarihine gore', () => {
    const result = autoAllocate(30000, [
      inv('nodue-new', 10000, null, '2026-09-20'),
      inv('nodue-old', 10000, null, '2026-09-01'),
      inv('due', 10000, '2026-12-01', '2026-10-01'),
    ])
    expect(result.map((r) => r.invoiceId)).toEqual([
      'due',
      'nodue-old',
      'nodue-new',
    ])
  })

  it('artan tutar dagitilmaz (avans)', () => {
    expect(autoAllocate(25000, [inv('a', 10000, null, '2026-09-01')])).toEqual([
      { invoiceId: 'a', amount: 10000 },
    ])
  })
})
