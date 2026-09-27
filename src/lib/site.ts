/** Tanıtım sitesi; hukuki metinler orada durur. */
export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined) ||
  'https://imalathanem.com'
).replace(/\/+$/, '')

export const LEGAL_LINKS = {
  kvkk: `${SITE_URL}/kvkk`,
  privacy: `${SITE_URL}/gizlilik`,
  terms: `${SITE_URL}/kullanim-kosullari`,
}
