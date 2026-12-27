import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut, Monitor, ShieldCheck, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { ClarityConsentCard } from '@/components/ClarityConsent'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { ChangePasswordForm } from '@/components/security/ChangePasswordForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { describeDevice } from '@/lib/device'
import { formatDateTimeTr } from '@/lib/production'
import { authService } from '@/services/auth.service'

const SESSIONS_KEY = ['auth', 'sessions']

/**
 * Herkesin kendi hesabı için: hangi cihazlarda açık olduğunu görür,
 * tanımadığı cihazı tek tuşla kapatır.
 */
export function SecurityPage() {
  const queryClient = useQueryClient()

  const sessionsQuery = useQuery({
    queryKey: SESSIONS_KEY,
    queryFn: authService.listSessions,
  })

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: SESSIONS_KEY })

  const revokeMutation = useMutation({
    mutationFn: authService.revokeSession,
    onSuccess: async () => {
      toast.success('Cihazdan çıkış yapıldı')
      await refresh()
    },
  })

  const revokeOthersMutation = useMutation({
    mutationFn: authService.revokeOtherSessions,
    onSuccess: async () => {
      toast.success('Diğer tüm cihazlardan çıkış yapıldı')
      await refresh()
    },
  })

  const otherCount =
    sessionsQuery.data?.filter((session) => !session.current).length ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Güvenlik"
        description="Hesabınızın açık olduğu cihazlar"
        actions={
          otherCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              disabled={revokeOthersMutation.isPending}
              onClick={() => revokeOthersMutation.mutate()}
            >
              <LogOut className="mr-1.5 size-4" aria-hidden="true" />
              Diğer cihazlardan çık
            </Button>
          ) : null
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Açık oturumlar</CardTitle>
          <CardDescription>
            Tanımadığınız bir cihaz görürseniz çıkış yapın ve işletme sahibine
            haber verin. Oturumlar 7 gün kullanılmazsa kendiliğinden kapanır.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState
            query={sessionsQuery}
            skeleton={
              <div className="space-y-2">
                {Array.from({ length: 2 }).map((_, index) => (
                  <Skeleton key={index} className="h-16 w-full" />
                ))}
              </div>
            }
          >
            {(sessions) => (
              <ul className="divide-y divide-border">
                {sessions.map((session) => {
                  const name = describeDevice(session.userAgent)
                  const isMobile = /iPhone|iPad|Android|malathanem Mobil/.test(
                    session.userAgent,
                  )
                  const Icon = isMobile ? Smartphone : Monitor

                  return (
                    <li
                      key={session.id}
                      aria-label={name}
                      className="flex items-center gap-3 py-3"
                    >
                      <Icon
                        className="size-5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          {name}
                          {session.current ? (
                            <Badge variant="secondary">Bu cihaz</Badge>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Son kullanım {formatDateTimeTr(session.lastUsedAt)}
                        </p>
                      </div>
                      {session.current ? null : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(session.id)}
                        >
                          Çıkış yap
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </QueryState>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Şifre değiştir</CardTitle>
          <CardDescription>
            Şifrenizi değiştirdiğinizde bu cihaz dışındaki tüm oturumlar
            kapanır.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <ClarityConsentCard />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck
              className="size-5 text-brand-dark"
              aria-hidden="true"
            />
            Hesabınız nasıl korunuyor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>Şifreniz geri çevrilemez biçimde saklanır; kimse göremez.</li>
            <li>Üst üste 5 hatalı denemede hesap 15 dakika kilitlenir.</li>
            <li>
              Oturum bilgisi tarayıcıdaki betiklere kapalı bir çerezde durur.
            </li>
            <li>Ekipten çıkarılan kişinin tüm cihazları anında kapanır.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
