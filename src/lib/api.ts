import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiErrorResponse } from '../types/auth.types'

/**
 * Tokenlar tarayici deposunda tutulmaz:
 * - access token yalnizca bellekte (sayfa yenilenince cerezle yeniden alinir)
 * - refresh token sunucunun httpOnly cerezinde; betik hic goremez
 * localStorage'da yalnizca "oturum acilmisti" ipucu durur; gizli degildir,
 * giris yapmamis ziyaretci icin bosuna yenileme istegi atilmasin diye var.
 */
const SESSION_HINT_KEY = 'imalathanem.session'
const LEGACY_KEYS = ['imalathanem.accessToken', 'imalathanem.refreshToken']

let accessToken: string | null = null

export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

/** Yenileme ayri istemciden gider: kendi 401'i yeniden yenilemeyi tetiklemesin. */
export const refreshClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

function safeStorage(action: () => void): void {
  try {
    action()
  } catch {
    // Gizli sekme vb. depolama kapaliysa ipucu olmadan da calisir.
  }
}

export function getAccessToken(): string | null {
  return accessToken
}

export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1'
  } catch {
    return false
  }
}

export function setAuthSession(session: { accessToken: string }): void {
  accessToken = session.accessToken
  safeStorage(() => localStorage.setItem(SESSION_HINT_KEY, '1'))
}

export function clearAuthSession(): void {
  accessToken = null
  safeStorage(() => localStorage.removeItem(SESSION_HINT_KEY))
}

/** Onceki surum tokenlari localStorage'da tutuyordu; kalintilari sil. */
export function migrateLegacyTokens(): void {
  safeStorage(() => {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key)
    }
  })
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }

  return config
})

let refreshPromise: Promise<string> | null = null

/** Cerezle yeni access token alir. Es zamanli cagrilar tek istekte birlesir. */
export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= refreshClient
    .post<{ accessToken: string }>('/auth/refresh')
    .then((response) => {
      setAuthSession(response.data)
      return response.data.accessToken
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

const AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/accept-invitation',
]

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !AUTH_PATHS.some((path) => originalRequest.url?.includes(path))
    ) {
      originalRequest._retry = true

      try {
        const token = await refreshAccessToken()
        originalRequest.headers.Authorization = `Bearer ${token}`
        return apiClient(originalRequest)
      } catch {
        clearAuthSession()
      }
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (error.response?.status === 429) {
      const message = error.response.data?.message
      // Genel istek sinirlayici Ingilizce doner; hesap kilidi kendi mesajini verir.
      return typeof message === 'string' &&
        !message.startsWith('ThrottlerException')
        ? message
        : 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.'
    }

    const message = error.response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (typeof message === 'string') {
      return message
    }

    if (!error.response) {
      return 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Beklenmeyen bir hata oluştu'
}
