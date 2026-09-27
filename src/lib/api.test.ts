import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  apiClient,
  clearAuthSession,
  getAccessToken,
  hasSessionHint,
  migrateLegacyTokens,
  refreshClient,
  setAuthSession,
} from '@/lib/api'

/**
 * Tokenlar tarayici deposunda durmaz: access token bellekte, refresh token
 * sunucunun httpOnly cerezinde. XSS ile localStorage okunsa da token yok.
 */
describe('api oturum yonetimi', () => {
  const originalApiAdapter = apiClient.defaults.adapter
  const originalRefreshAdapter = refreshClient.defaults.adapter

  const respond =
    (
      handler: (config: InternalAxiosRequestConfig) => {
        status: number
        data?: unknown
      },
    ): AxiosAdapter =>
    async (config) => {
      const { status, data } = handler(config)
      const response = {
        data,
        status,
        statusText: String(status),
        headers: {},
        config,
      }
      if (status >= 400) {
        const error = Object.assign(new Error(`HTTP ${status}`), {
          isAxiosError: true,
          config,
          response,
        })
        throw error
      }
      return response
    }

  beforeEach(() => {
    localStorage.clear()
    clearAuthSession()
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalApiAdapter
    refreshClient.defaults.adapter = originalRefreshAdapter
  })

  it('access tokeni localStorage a yazmaz', () => {
    setAuthSession({ accessToken: 'gizli-token' })

    expect(getAccessToken()).toBe('gizli-token')
    expect(JSON.stringify({ ...localStorage })).not.toContain('gizli-token')
    expect(hasSessionHint()).toBe(true)
  })

  it('eski surumden kalan tokenlari siler', () => {
    localStorage.setItem('imalathanem.accessToken', 'eski-access')
    localStorage.setItem('imalathanem.refreshToken', 'eski-refresh')

    migrateLegacyTokens()

    expect(localStorage.getItem('imalathanem.accessToken')).toBeNull()
    expect(localStorage.getItem('imalathanem.refreshToken')).toBeNull()
  })

  it('401 alinca cerezle yenileyip istegi tekrarlar', async () => {
    setAuthSession({ accessToken: 'eski' })
    const seen: Array<string | undefined> = []

    apiClient.defaults.adapter = respond((config) => {
      const auth = config.headers.Authorization as string | undefined
      seen.push(auth)
      return auth === 'Bearer yeni'
        ? { status: 200, data: { ok: true } }
        : { status: 401 }
    })
    refreshClient.defaults.adapter = respond((config) => {
      expect(config.withCredentials).toBe(true)
      return { status: 200, data: { accessToken: 'yeni' } }
    })

    const response = await apiClient.get('/auth/me')

    expect(response.data).toEqual({ ok: true })
    expect(seen).toEqual(['Bearer eski', 'Bearer yeni'])
    expect(getAccessToken()).toBe('yeni')
  })

  it('yenileme basarisizsa oturumu temizler', async () => {
    setAuthSession({ accessToken: 'eski' })
    apiClient.defaults.adapter = respond(() => ({ status: 401 }))
    refreshClient.defaults.adapter = respond(() => ({ status: 401 }))

    await expect(apiClient.get('/auth/me')).rejects.toBeDefined()

    expect(getAccessToken()).toBeNull()
    expect(hasSessionHint()).toBe(false)
  })

  it('es zamanli 401 lerde tek yenileme yapar', async () => {
    setAuthSession({ accessToken: 'eski' })
    let refreshCalls = 0

    apiClient.defaults.adapter = respond((config) =>
      config.headers.Authorization === 'Bearer yeni'
        ? { status: 200, data: {} }
        : { status: 401 },
    )
    refreshClient.defaults.adapter = respond(() => {
      refreshCalls += 1
      return { status: 200, data: { accessToken: 'yeni' } }
    })

    await Promise.all([
      apiClient.get('/a'),
      apiClient.get('/b'),
      apiClient.get('/c'),
    ])

    expect(refreshCalls).toBe(1)
  })
})
