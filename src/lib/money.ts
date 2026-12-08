import { DEFAULT_CURRENCY, type Currency } from '@/types/account.types'

/** Yeni muhasebe uclari tutarlari kurus tam sayi olarak tasir. */
export function kurusToTl(kurus: number): number {
  return kurus / 100
}

export function tlToKurus(tl: number): number {
  return Math.round(tl * 100)
}

/** Faturada kurus her zaman gorunur (cari bakiyedeki gibi yuvarlanmaz). */
export function formatKurus(
  kurus: number,
  currency: Currency = DEFAULT_CURRENCY,
): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(kurusToTl(kurus))
}
