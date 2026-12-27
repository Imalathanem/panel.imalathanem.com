/**
 * Microsoft Clarity (ekran kaydı ve ısı haritası). Kullanıcı kabul etmeden
 * hiçbir istek gitmez. Metinler index.html'deki data-clarity-mask ile gizlenir;
 * Clarity aria-label değerlerini ve sayfa adresini gizlemez, bu yüzden oralara
 * müşteri veya personel bilgisi yazılmamalı.
 */
const PROJECT_ID = 'zza6aeul5f'
const PRODUCTION_HOST = 'panel.imalathanem.com'
const CONSENT_KEY = 'imalathanem.clarityConsent'

export type ClarityConsent = 'granted' | 'denied'

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] }

declare global {
  interface Window {
    clarity?: ClarityFn
  }
}

const listeners = new Set<() => void>()

/** Yerel ve önizleme sürümleri projeye veri göndermez. */
export function isClarityAvailable(): boolean {
  return window.location.hostname === PRODUCTION_HOST
}

export function getClarityConsent(): ClarityConsent | null {
  const value = localStorage.getItem(CONSENT_KEY)
  return value === 'granted' || value === 'denied' ? value : null
}

export function subscribeClarityConsent(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setClarityConsent(consent: ClarityConsent): void {
  localStorage.setItem(CONSENT_KEY, consent)
  listeners.forEach((listener) => listener())
  if (consent === 'granted') {
    loadClarity()
  } else if (window.clarity) {
    // Çerezleri siler; yenileme çalışan kaydı tamamen durdurur.
    sendConsent('denied')
    window.location.reload()
  }
}

export function loadClarity(): void {
  if (
    !isClarityAvailable() ||
    getClarityConsent() !== 'granted' ||
    window.clarity
  ) {
    return
  }

  // Betik yüklenene kadar çağrıları sırada tutan resmi Clarity kuyruğu.
  const queue: ClarityFn = (...args) => {
    ;(queue.q ??= []).push(args)
  }
  window.clarity = queue
  sendConsent('granted')

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.clarity.ms/tag/${PROJECT_ID}`
  document.head.append(script)
}

function sendConsent(analytics: ClarityConsent): void {
  window.clarity?.('consentv2', {
    ad_Storage: 'denied',
    analytics_Storage: analytics,
  })
}
