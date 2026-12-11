import { apiClient, clearAuthSession, setAuthSession } from '@/lib/api'
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth.schema'
import type { AuthProfile, AuthSession, SessionInfo } from '@/types/auth.types'

type RegisterPayload = Omit<RegisterFormValues, 'confirmPassword'>

function loginIdentity(value: string) {
  const identity = value.trim()
  return identity.includes('@') ? { email: identity } : { phone: identity }
}

export const authService = {
  async login(payload: LoginFormValues): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>('/auth/login', {
      ...loginIdentity(payload.email),
      password: payload.password,
    })
    setAuthSession(response.data)
    return response.data
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>(
      '/auth/register',
      payload,
    )
    setAuthSession(response.data)
    return response.data
  },

  async getProfile(): Promise<AuthProfile> {
    const response = await apiClient.get<AuthProfile>('/auth/me')
    return response.data
  },

  /** Refresh cerezi istekle gider; sunucu oturumu kapatip cerezi siler. */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout')
    } catch {
      // Cikis sunucuda idempotent; ag hatasinda da yerel oturum kapanir.
    }

    clearAuthSession()
  },

  /** Yanıt her zaman aynı; e-postanın kayıtlı olup olmadığı anlaşılmaz. */
  async forgotPassword(email: string): Promise<void> {
    await apiClient.post('/auth/forgot-password', loginIdentity(email))
  },

  async acceptInvitation(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/accept-invitation', { token, newPassword })
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/reset-password', { token, newPassword })
  },

  /** Yanlış mevcut şifrede sunucu 400 döner (oturum yenilemesi tetiklenmez). */
  async changePassword(payload: {
    currentPassword: string
    newPassword: string
  }): Promise<void> {
    await apiClient.post('/auth/change-password', payload)
  },

  async listSessions(): Promise<SessionInfo[]> {
    const response = await apiClient.get<SessionInfo[]>('/auth/sessions')
    return response.data
  },

  async revokeSession(id: string): Promise<void> {
    await apiClient.delete(`/auth/sessions/${id}`)
  },

  async revokeOtherSessions(): Promise<void> {
    await apiClient.post('/auth/sessions/revoke-others')
  },
}
