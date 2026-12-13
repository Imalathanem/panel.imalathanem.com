import { describe, expect, it } from 'vitest'
import { describeDevice } from '@/lib/device'

describe('cihaz adi', () => {
  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
      'Chrome · Windows',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0',
      'Edge · Windows',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      'Safari · iPhone',
    ],
    [
      'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
      'Chrome · Android',
    ],
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Gecko/20100101 Firefox/130.0',
      'Firefox · Mac',
    ],
    // HTTP başlığı ASCII olmak zorunda: uygulama bu biçimi gönderir.
    [
      'Imalathanem Mobil (iPhone 15; iOS 18.1)',
      'İmalathanem Mobil · iPhone 15',
    ],
    ['Imalathanem Mobil (Pixel 8; Android 15)', 'İmalathanem Mobil · Pixel 8'],
    ['okhttp/4.12.0', 'Bilinmeyen cihaz'],
    ['', 'Bilinmeyen cihaz'],
  ])('%s', (userAgent, expected) => {
    expect(describeDevice(userAgent)).toBe(expected)
  })
})
