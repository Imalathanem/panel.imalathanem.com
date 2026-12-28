import { useEffect, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  getClarityConsent,
  isClarityAvailable,
  loadClarity,
  setClarityConsent,
  subscribeClarityConsent,
} from '@/lib/clarity'
import { LEGAL_LINKS } from '@/lib/site'

function useClarityConsent() {
  return useSyncExternalStore(subscribeClarityConsent, getClarityConsent)
}

/** Seçim yapılana kadar görünür. Yalnızca oturum açılmış kabukta kullanılır. */
export function ClarityConsentBar() {
  const consent = useClarityConsent()

  useEffect(() => loadClarity(), [])

  if (!isClarityAvailable() || consent) return null

  return (
    <section
      aria-labelledby="cerez-basligi"
      className="sticky bottom-0 z-20 border-t border-border bg-card px-4 py-3 shadow-lg sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
        <div className="min-w-60 flex-1 text-sm">
          <h2 id="cerez-basligi" className="font-semibold">
            Çerez Politikası
          </h2>
          <p>
            Oturum için zorunlu bir çerez kullanırız. Kabul ederseniz Microsoft
            Clarity çerezleriyle panel kullanımınızı izleriz; yazılar ve
            görseller gizlenir.{' '}
            <a
              href={LEGAL_LINKS.privacy}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Çerez politikasının tamamı
            </a>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setClarityConsent('denied')}
          >
            Reddet
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setClarityConsent('granted')}
          >
            Çerezleri kabul et
          </Button>
        </div>
      </div>
    </section>
  )
}

/** Güvenlik sayfasında verilen kararı değiştirir. */
export function ClarityConsentCard() {
  const consent = useClarityConsent()

  if (!isClarityAvailable() || !consent) return null

  const granted = consent === 'granted'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Çerez tercihleri</CardTitle>
        <CardDescription>
          {granted
            ? 'Panel kullanımınız Microsoft Clarity ile kaydediliyor. Yazılar ve tutarlar gizlenir.'
            : 'Panel kullanımınız kaydedilmiyor.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="outline"
          onClick={() => setClarityConsent(granted ? 'denied' : 'granted')}
        >
          {granted ? 'Kaydı durdur' : 'Kayda izin ver'}
        </Button>
      </CardContent>
    </Card>
  )
}
