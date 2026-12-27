import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadClarity, setClarityConsent } from '@/lib/clarity'

const reload = vi.fn()

function visit(hostname: string) {
  vi.stubGlobal('location', { hostname, reload })
}

const scripts = () =>
  document.querySelectorAll('script[src^="https://www.clarity.ms/"]')

describe('clarity', () => {
  beforeEach(() => {
    localStorage.clear()
    reload.mockClear()
    delete window.clarity
    scripts().forEach((script) => script.remove())
    visit('panel.imalathanem.com')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('onay yokken ve ret sonrasında yüklenmez', () => {
    loadClarity()
    expect(scripts()).toHaveLength(0)
    setClarityConsent('denied')
    loadClarity()
    expect(scripts()).toHaveLength(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('kabulde reklam izni olmadan bir kez yüklenir', () => {
    setClarityConsent('granted')
    loadClarity()
    expect(scripts()).toHaveLength(1)
    expect(window.clarity?.q).toEqual([
      ['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }],
    ])
  })

  it('izin geri alınınca çerez izni kapanır ve sayfa yenilenir', () => {
    setClarityConsent('granted')
    const clarity = vi.fn()
    window.clarity = clarity
    setClarityConsent('denied')
    expect(clarity).toHaveBeenCalledWith('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: 'denied',
    })
    expect(reload).toHaveBeenCalledOnce()
  })

  it('canlı alan adı dışında yüklenmez', () => {
    visit('localhost')
    setClarityConsent('granted')
    expect(scripts()).toHaveLength(0)
  })
})
