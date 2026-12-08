import { createContext } from 'react'
import type { AuthProfile } from '@/types/auth.types'

export interface AuthContextValue {
  isAuthenticated: boolean
  profile: AuthProfile | null
  setProfile: (profile: AuthProfile | null) => void
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
