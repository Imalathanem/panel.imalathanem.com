import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Status = 'active' | 'disabled'
type Organization = {
  id: string
  name: string
  slug: string
  status: Status
  createdAt: string
}
type Page = { items: Organization[]; nextCursor: string | null }

async function opsRequest<T>(
  key: string,
  path = '',
  init?: RequestInit,
): Promise<T> {
  const response = await fetch('/api/ops/organizations' + path, {
    ...init,
    credentials: 'omit',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
  })
  if (response.status === 401) {
    throw new Error(
      'Operasyon anahtarı geçersiz veya operasyon erişimi kapalı.',
    )
  }
  if (!response.ok) throw new Error('İşlem tamamlanamadı. Tekrar deneyin.')
  return response.json()
}

export default function OpsPage() {
  const [key, setKey] = useState('')
  const [draftKey, setDraftKey] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ search: '', cursors: [''] })
  const [page, setPage] = useState<Page | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [health, setHealth] = useState({
    api: 'Kontrol ediliyor',
    db: 'Kontrol ediliyor',
  })

  async function checkHealth() {
    setHealth({ api: 'Kontrol ediliyor', db: 'Kontrol ediliyor' })
    try {
      const response = await fetch('/api/health', {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      const body = await response.json()
      if (response.ok && body.db === 'up') {
        setHealth({ api: 'Erişilebilir', db: 'Erişilebilir' })
        return
      }
      if (response.status === 503 && body.db === 'down') {
        setHealth({ api: 'Erişilebilir', db: 'Erişilemiyor' })
        return
      }
    } catch {
      // Vekil ve ağ hatalarında MongoDB durumu bilinmez.
    }
    setHealth({ api: 'Doğrulanamadı', db: 'Bilinmiyor' })
  }

  useEffect(() => {
    void checkHealth()
  }, [])

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await work()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'İşlem tamamlanamadı.')
    } finally {
      setBusy(false)
    }
  }

  async function load(accessKey: string, term: string, cursors: string[]) {
    const query = new URLSearchParams({ search: term })
    const before = cursors.at(-1)
    if (before) query.set('before', before)
    const result = await opsRequest<Page>(accessKey, `?${query}`)
    setFilters({ search: term, cursors })
    setPage(result)
  }

  function signIn(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const accessKey = draftKey.trim()
      await load(accessKey, '', [''])
      setDraftKey('')
      setKey(accessKey)
    })
  }

  function updateStatus(organization: Organization) {
    const status = organization.status === 'active' ? 'disabled' : 'active'
    const prompt =
      status === 'disabled'
        ? `${organization.name} firmasının yeni girişlerini ve mevcut oturumlarının erişimini askıya almak istiyor musunuz?`
        : `${organization.name} firmasının erişimini yeniden açmak istiyor musunuz?`
    if (!window.confirm(prompt)) return

    void run(async () => {
      const result = await opsRequest<{ status: Status }>(
        key,
        `/${organization.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      )
      setPage(
        (current) =>
          current && {
            ...current,
            items: current.items.map((item) =>
              item.id === organization.id
                ? { ...item, status: result.status }
                : item,
            ),
          },
      )
      setNotice(
        status === 'disabled'
          ? 'Firma erişimi askıya alındı.'
          : 'Firma erişimi açıldı.',
      )
    })
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">İmalathanem Operasyon</h1>
        {key && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              setKey('')
              setPage(null)
              setSearch('')
              setError('')
              setNotice('')
            }}
          >
            Çıkış yap
          </Button>
        )}
      </header>

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}

      {!key ? (
        <form
          onSubmit={signIn}
          className="max-w-md space-y-3 rounded-lg border bg-card p-5"
        >
          <label htmlFor="ops-key" className="block font-medium">
            Operasyon anahtarı
          </label>
          <Input
            id="ops-key"
            type="password"
            value={draftKey}
            required
            autoComplete="off"
            disabled={busy}
            onChange={(event) => setDraftKey(event.target.value)}
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Doğrulanıyor…' : 'Panele gir'}
          </Button>
        </form>
      ) : (
        <>
          <section
            className="space-y-4 rounded-lg border bg-card p-5"
            aria-labelledby="ops-health"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="ops-health" className="text-lg font-semibold">
                Sistem durumu
              </h2>
              <Button
                variant="outline"
                disabled={health.api === 'Kontrol ediliyor'}
                onClick={() => void checkHealth()}
              >
                Durumu yenile
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-4" aria-live="polite">
              <div>
                <dt className="text-muted-foreground">API</dt>
                <dd>{health.api}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">MongoDB</dt>
                <dd>{health.db}</dd>
              </div>
            </dl>
          </section>

          <section
            className="space-y-4"
            aria-labelledby="ops-customers"
            aria-busy={busy}
          >
            <h2 id="ops-customers" className="text-lg font-semibold">
              Müşteri firmalar
            </h2>
            <form
              className="flex max-w-lg items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                void run(() => load(key, search.trim(), ['']))
              }}
            >
              <div className="flex-1 space-y-1">
                <label htmlFor="firm-search" className="text-sm">
                  Firma adı veya kısa adı
                </label>
                <Input
                  id="firm-search"
                  type="search"
                  maxLength={100}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy}>
                Ara
              </Button>
            </form>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th scope="col" className="p-3">
                      Firma
                    </th>
                    <th scope="col" className="p-3">
                      Kayıt tarihi
                    </th>
                    <th scope="col" className="p-3">
                      Erişim
                    </th>
                    <th scope="col" className="p-3">
                      İşlem
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page?.items.map((organization) => (
                    <tr key={organization.id} className="border-t">
                      <th scope="row" className="p-3 font-medium">
                        {organization.name}
                        <span className="block text-muted-foreground">
                          {organization.slug}
                        </span>
                      </th>
                      <td className="p-3">
                        {new Date(organization.createdAt).toLocaleDateString(
                          'tr-TR',
                        )}
                      </td>
                      <td className="p-3">
                        {organization.status === 'active' ? 'Açık' : 'Askıda'}
                      </td>
                      <td className="p-3">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => updateStatus(organization)}
                        >
                          {organization.status === 'active'
                            ? 'Askıya al'
                            : 'Erişimi aç'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {page?.items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-5 text-muted-foreground">
                        Firma bulunamadı.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {(filters.cursors.length > 1 || page?.nextCursor) && (
              <nav
                className="flex items-center justify-end gap-2"
                aria-label="Firma sayfaları"
              >
                <Button
                  variant="outline"
                  disabled={busy || filters.cursors.length === 1}
                  onClick={() =>
                    void run(() =>
                      load(key, filters.search, filters.cursors.slice(0, -1)),
                    )
                  }
                >
                  Önceki
                </Button>
                <span className="text-sm">Sayfa {filters.cursors.length}</span>
                <Button
                  variant="outline"
                  disabled={busy || !page?.nextCursor}
                  onClick={() => {
                    const cursor = page?.nextCursor
                    if (cursor)
                      void run(() =>
                        load(key, filters.search, [...filters.cursors, cursor]),
                      )
                  }}
                >
                  Sonraki
                </Button>
              </nav>
            )}
          </section>
        </>
      )}
    </main>
  )
}
