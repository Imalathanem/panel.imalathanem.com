import {
  apiClient,
  clearAuthSession,
  getStoredRefreshToken,
  persistAuthSession,
} from '@/lib/api'
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth.schema'
import type { AuthProfile, AuthSession } from '@/types/auth.types'

type RegisterPayload = Omit<RegisterFormValues, 'confirmPassword'>

export const authService = {
  async login(payload: LoginFormValues): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>('/auth/login', payload)
    persistAuthSession(response.data)
    return response.data
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>(
      '/auth/register',
      payload,
    )
    persistAuthSession(response.data)
    return response.data
  },

  async getProfile(): Promise<AuthProfile> {
    const response = await apiClient.get<AuthProfile>('/auth/me')
    return response.data
  },

  async logout(): Promise<void> {
    const refreshToken = getStoredRefreshToken()

    if (refreshToken) {
      try {
        await apiClient.post('/auth/logout', { refreshToken })
      } catch {
        // Logout is idempotent on the server side.
      }
    }

    clearAuthSession()
  },
}
