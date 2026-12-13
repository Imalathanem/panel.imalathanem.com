import { CalendarCheck, Lock, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { buttonVariants } from '@/components/ui/button-variants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { hasFullAccess, trialDaysLeft } from '@/lib/plan'
import { cn } from '@/lib/utils'

const SUBSCRIPTION_MAIL =
  'mailto:merhaba@imalathanem.com?subject=Abonelik%20talebi'

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Plan durumu ve abonelik icin iletisim. Odeme simdilik elle alinir. */
export function SubscriptionPage() {
  const { profile } = useAuth()
  const organization = profile?.organization
  const subscription = organization?.subscription
  const daysLeft = trialDaysLeft(organization)

  let status: string
  if (!subscription) {
    status = ''
  } else if (subscription.plan === 'paid' && subscription.paidUntil) {
    status = `Aboneliğiniz ${formatDate(subscription.paidUntil)} tarihine kadar etkin.`
  } else if (subscription.plan === 'trial') {
    status = `Deneme sürenizin bitmesine ${daysLeft} gün kaldı (${formatDate(subscription.trialEndsAt)}).`
  } else {
    status = `Deneme süreniz ${formatDate(subscription.trialEndsAt)} tarihinde bitti. Puantajı ücretsiz kullanmaya devam edebilirsiniz.`
  }

  return (
    <>
      <PageHeader title="Abonelik" description={status} />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck className="size-4" aria-hidden="true" />
              Ücretsiz
            </CardTitle>
            <CardDescription>Süresiz, reklamlı.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Personel listesi ve günlük puantaj, aylık özet.</p>
            <Link
              to="/puantaj"
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Puantaja git
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="size-4" aria-hidden="true" />
              Tam sürüm
            </CardTitle>
            <CardDescription>Reklamsız, tüm modüller.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              İş emirleri, stok, muhasebe, raporlar, ekip ve ayarlar. Abonelik
              için bize yazın; ödemeniz alındığında hesabınız hemen açılır.
            </p>
            {hasFullAccess(organization) &&
            subscription?.plan === 'paid' ? null : (
              <a href={SUBSCRIPTION_MAIL} className={cn(buttonVariants())}>
                <Mail className="size-4" aria-hidden="true" />
                Abonelik talep et
              </a>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
