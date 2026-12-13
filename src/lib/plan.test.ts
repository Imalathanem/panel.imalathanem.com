import { describe, expect, it } from 'vitest'
import { hasFullAccess, showsAds, trialDaysLeft } from './plan'
import type { Organization } from '@/types/auth.types'

const org = (
  plan: 'paid' | 'trial' | 'free',
  trialEndsAt = '2026-12-20T00:00:00Z',
) =>
  ({
    subscription: { plan, trialEndsAt, paidUntil: null },
  }) as Pick<Organization, 'subscription'>

describe('plan', () => {
  it('yalniz free planda moduller kilitli ve reklam var', () => {
    expect(hasFullAccess(org('free'))).toBe(false)
    expect(showsAds(org('free'))).toBe(true)
    expect(hasFullAccess(org('trial'))).toBe(true)
    expect(hasFullAccess(org('paid'))).toBe(true)
    expect(showsAds(org('paid'))).toBe(false)
  })

  it('profil yokken kilit gostermez', () => {
    expect(hasFullAccess(undefined)).toBe(true)
    expect(showsAds(undefined)).toBe(false)
  })

  it('kalan gunu yukari yuvarlar, deneme disinda null', () => {
    const now = new Date('2026-12-14T12:00:00Z')
    expect(trialDaysLeft(org('trial'), now)).toBe(6)
    expect(trialDaysLeft(org('paid'), now)).toBeNull()
  })
})
