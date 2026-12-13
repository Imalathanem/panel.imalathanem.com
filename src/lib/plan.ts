import axios from 'axios'
import type { ApiErrorResponse, Organization } from '@/types/auth.types'

type PlanSubject = Pick<Organization, 'subscription'> | null | undefined

/** API'nin 403 yanitinda dondugu kod: deneme bitti, modul ucretli. */
export const PLAN_REQUIRED = 'PLAN_REQUIRED'

/**
 * Profil henuz yuklenmediyse kilit gosterme: yanlis bir "kilitli" anligi
 * yerine API'nin 403'u son sozu soyler.
 */
export function hasFullAccess(organization: PlanSubject): boolean {
  return organization?.subscription?.plan !== 'free'
}

export function showsAds(organization: PlanSubject): boolean {
  return organization?.subscription?.plan === 'free'
}

/** Deneme suruyorsa kalan tam gun sayisi (son gun 1), degilse null. */
export function trialDaysLeft(
  organization: PlanSubject,
  now: Date = new Date(),
): number | null {
  const subscription = organization?.subscription
  if (subscription?.plan !== 'trial') return null
  const ms = new Date(subscription.trialEndsAt).getTime() - now.getTime()
  return Math.max(1, Math.ceil(ms / 86_400_000))
}

export function isPlanRequiredError(error: unknown): boolean {
  return (
    axios.isAxiosError<ApiErrorResponse>(error) &&
    error.response?.status === 403 &&
    error.response.data?.code === PLAN_REQUIRED
  )
}
