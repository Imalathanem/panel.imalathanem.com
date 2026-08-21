import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getStoredAccessToken } from '@/lib/api'
import { authService } from '@/services/auth.service'

export function GuestRoute() {
  const isAuthenticated = Boolean(getStoredAccessToken())

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function ProtectedRoute() {
  const location = useLocation()
  const { setProfile } = useAuth()
  const isAuthenticated = Boolean(getStoredAccessToken())

  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    enabled: isAuthenticated,
    staleTime: 60_000,
  })

  useEffect(() => {
    if (profileQuery.data) {
      setProfile(profileQuery.data)
    }
  }, [profileQuery.data, setProfile])

  if (!isAuthenticated) {
    return <Navigate to="/giris" replace state={{ from: location.pathname }} />
  }

  if (profileQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Yükleniyor...
      </div>
    )
  }

  if (profileQuery.isError) {
    return <Navigate to="/giris" replace />
  }

  const processSteps = profileQuery.data?.organization.processSteps ?? null
  const isOnboarding = location.pathname === '/onboarding'

  if (processSteps === null && !isOnboarding) {
    return <Navigate to="/onboarding" replace />
  }

  if (processSteps !== null && isOnboarding) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function OwnerRoute() {
  const { profile } = useAuth()
  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    staleTime: 60_000,
  })

  if (profileQuery.isLoading && !profile) {
    return null
  }

  const role = profileQuery.data?.user.role ?? profile?.user.role

  if (role && role !== 'owner') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
