import { describe, expect, it } from 'vitest'
import { formatKurus, kurusToTl, tlToKurus } from '@/lib/money'

describe('money', () => {
  it('TL -> kurus yuvarlar (kayan nokta hatasi yok)', () => {
    expect(tlToKurus(1250.5)).toBe(125050)
    expect(tlToKurus(0.1 + 0.2)).toBe(30)
    expect(tlToKurus(19.99)).toBe(1999)
  })

  it('kurus -> TL', () => {
    expect(kurusToTl(125050)).toBe(1250.5)
  })

  it('kurusu 2 haneli bicimler', () => {
    expect(formatKurus(125050)).toBe('₺1.250,50')
    expect(formatKurus(1000, 'EUR')).toBe('€10,00')
  })
})
