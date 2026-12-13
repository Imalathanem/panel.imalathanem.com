/**
 * Oturum listesinde "Chrome · Windows" gibi herkesin anlayacagi bir ad.
 * Kaba bir tahmin yeterli; amac kullanicinin kendi cihazini tanimasi.
 */
const BROWSERS: Array<[RegExp, string]> = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser/, 'Samsung Internet'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
  [/Version\/.*Safari\//, 'Safari'],
]

const SYSTEMS: Array<[RegExp, string]> = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Macintosh|Mac OS X/, 'Mac'],
  [/Linux/, 'Linux'],
]

function match(
  userAgent: string,
  rules: Array<[RegExp, string]>,
): string | null {
  return rules.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null
}

export function describeDevice(userAgent: string): string {
  // Mobil uygulama kendini "Imalathanem Mobil (<model>; <sistem>)" diye
  // tanıtır (HTTP başlığı ASCII olmalı; Android Türkçe karakteri reddeder).
  const mobile = /^[Iİ]malathanem Mobil \(([^;·)]+?)\s*[;·]/.exec(userAgent)
  if (mobile) return `İmalathanem Mobil · ${mobile[1]}`

  const browser = match(userAgent, BROWSERS)
  const system = match(userAgent, SYSTEMS)

  if (browser && system) return `${browser} · ${system}`
  return browser ?? system ?? 'Bilinmeyen cihaz'
}
