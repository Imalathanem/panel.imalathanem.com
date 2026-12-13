import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getAccessToken, hasSessionHint } from '@/lib/api'
import type { User } from '@/types/auth.types'
import { canManageTeam } from '@/lib/permissions'
import { hasFullAccess } from '@/lib/plan'
import { authService } from '@/services/auth.service'

/** Bellekte token ya da onceki oturum ipucu varsa sunucuya sormaya deger. */
function mightBeSignedIn(): boolean {
  return getAccessToken() !== null || hasSessionHint()
}

export function GuestRoute() {
  const probe = mightBeSignedIn()

  // Access token bellekte durdugu icin sayfa yenilenince bilinmez; cerez
  // hala gecerliyse /auth/me yenilemeyi tetikler ve kullanici panele doner.
  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    enabled: probe,
    retry: false,
    staleTime: 60_000,
  })

  if (probe && profileQuery.isLoading) {
    return null
  }

  if (probe && profileQuery.data) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function ProtectedRoute() {
  const location = useLocation()
  const { setProfile } = useAuth()
  const probe = mightBeSignedIn()

  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    enabled: probe,
    retry: false,
    staleTime: 60_000,
  })

  useEffect(() => {
    if (profileQuery.data) {
      setProfile(profileQuery.data)
    }
  }, [profileQuery.data, setProfile])

  if (!probe) {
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
  return <PermissionRoute allow={canManageTeam} />
}

export function PermissionRoute({ allow }: { allow: (user: User) => boolean }) {
  const { profile } = useAuth()
  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    staleTime: 60_000,
  })

  const user = query.data?.user ?? profile?.user
  if (!user) return null
  return allow(user) ? <Outlet /> : <Navigate to="/" replace />
}

/**
 * Deneme bitmis ucretsiz firmalari ucretli modullerden uzak tutar. Asil kilit
 * API'de; bu yalnizca kullaniciyi 403 yigini yerine aciklamaya goturur.
 */
export function PaidRoute({
  redirectTo = '/abonelik',
}: {
  redirectTo?: string
}) {
  const { profile } = useAuth()
  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getProfile,
    staleTime: 60_000,
  })

  const organization = query.data?.organization ?? profile?.organization
  if (!organization) return null
  return hasFullAccess(organization) ? (
    <Outlet />
  ) : (
    <Navigate to={redirectTo} replace />
  )
}
