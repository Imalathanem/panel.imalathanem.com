import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authService } from '@/services/auth.service'
import type { AuthProfile } from '@/types/auth.types'
import { AuthContext, type AuthContextValue } from './auth-context'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [profile, setProfile] = useState<AuthProfile | null>(null)

  const logout = useCallback(async () => {
    await authService.logout()
    setProfile(null)
    // Ayni tarayicida sonraki kullanici onceki firmanin verisini gormesin.
    queryClient.clear()
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: profile !== null,
      profile,
      setProfile,
      logout,
    }),
    [profile, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
