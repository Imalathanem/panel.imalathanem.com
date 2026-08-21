import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getStoredAccessToken } from '@/lib/api'
import { authService } from '@/services/auth.service'
import type { AuthProfile } from '@/types/auth.types'
import { AuthContext, type AuthContextValue } from './auth-context'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [profile, setProfile] = useState<AuthProfile | null>(null)

  const logout = useCallback(async () => {
    await authService.logout()
    setProfile(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(getStoredAccessToken()),
      profile,
      setProfile,
      logout,
    }),
    [profile, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
