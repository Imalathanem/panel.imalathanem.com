import { useEffect, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { showsAds } from '@/lib/plan'

const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined
const SLOT = import.meta.env.VITE_ADSENSE_SLOT as string | undefined
const SCRIPT_ID = 'adsbygoogle-js'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

/** Script yalnizca reklam gosterilecek firmada, ilk ihtiyacta yuklenir. */
function loadScript(client: string) {
  if (document.getElementById(SCRIPT_ID)) return
  const script = document.createElement('script')
  script.id = SCRIPT_ID
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  document.head.appendChild(script)
}

/**
 * Ucretsiz plandaki firmalara icerigin altinda tek, sabit boyutlu olmayan
 * banner. Ortam degiskenleri bos ya da plan ucretli/deneme ise hic render
 * edilmez; icerigin ustune binmez, acilir pencere acmaz.
 */
export function AdSenseSlot() {
  const { profile } = useAuth()
  const enabled = Boolean(CLIENT && SLOT) && showsAds(profile?.organization)
  const pushed = useRef(false)

  useEffect(() => {
    if (!enabled || !CLIENT || pushed.current) return
    loadScript(CLIENT)
    pushed.current = true
    try {
      ;(window.adsbygoogle = window.adsbygoogle ?? []).push({})
    } catch {
      // Reklam engelleyici: sayfa calismaya devam etsin.
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <aside aria-label="Reklam" className="mt-8 border-t border-border pt-4">
      <p className="mb-1 text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
        Reklam
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={CLIENT}
        data-ad-slot={SLOT}
        data-ad-format="horizontal"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
