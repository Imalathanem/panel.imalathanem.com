import type { CashAccountKind, CashMovementType } from '@/types/cash.types'
import type {
  InvoiceStatus,
  InvoiceType,
  InvoiceUnit,
  PaymentStatus,
  VatRate,
} from '@/types/invoice.types'
import type { PaymentMethod } from '@/types/payment.types'

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  taslak: 'Taslak',
  kesildi: 'Kesildi',
  gonderiliyor: 'Gönderiliyor',
  gonderildi: 'Gönderildi',
  kabul: 'Kabul edildi',
  red: 'Reddedildi',
  hata: 'Gönderim hatası',
  iptal: 'İptal',
}

export const INVOICE_STATUS_TONE: Record<
  InvoiceStatus,
  'wait' | 'run' | 'ship' | 'ok'
> = {
  taslak: 'wait',
  kesildi: 'ok',
  gonderiliyor: 'ship',
  gonderildi: 'ship',
  kabul: 'ok',
  red: 'run',
  hata: 'run',
  iptal: 'wait',
}

export const INVOICE_TYPE_LABELS: Record<InvoiceType, string> = {
  SATIS: 'Satış',
  IADE: 'İade',
  TEVKIFAT: 'Tevkifatlı',
  ISTISNA: 'KDV istisnalı',
  OZELMATRAH: 'Özel matrah',
}

export const INVOICE_UNITS: InvoiceUnit[] = [
  'C62',
  'KGM',
  'MTR',
  'MTK',
  'SET',
  'HUR',
  'DAY',
]

export const INVOICE_UNIT_LABELS: Record<InvoiceUnit, string> = {
  C62: 'Adet',
  KGM: 'kg',
  MTR: 'Metre',
  MTK: 'm²',
  SET: 'Takım',
  HUR: 'Saat',
  DAY: 'Gün',
}

export const VAT_RATES: VatRate[] = [20, 10, 1, 0]

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  odenmedi: 'Ödenmedi',
  kismi: 'Kısmi ödendi',
  odendi: 'Ödendi',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  nakit: 'Nakit',
  havale: 'Havale/EFT',
  kart: 'Kredi kartı',
  diger: 'Diğer',
}

export const CASH_ACCOUNT_KIND_LABELS: Record<CashAccountKind, string> = {
  kasa: 'Kasa',
  banka: 'Banka',
  pos: 'POS',
}

export const CASH_MOVEMENT_LABELS: Record<CashMovementType, string> = {
  acilis: 'Açılış',
  tahsilat: 'Tahsilat',
  odeme: 'Ödeme',
  virman_giris: 'Virman (giriş)',
  virman_cikis: 'Virman (çıkış)',
  duzeltme: 'İptal',
}

const ISSUED: InvoiceStatus[] = [
  'kesildi',
  'gonderiliyor',
  'gonderildi',
  'kabul',
  'hata',
]

export function isIssued(status: InvoiceStatus): boolean {
  return ISSUED.includes(status)
}

export interface GibCode {
  code: string
  label: string
  defaultRate: number | null
}

/* api.imalathanem.com/src/common/invoice/gib-codes.ts kopyasi. */
/**
 * GIB "UBL-TR Kod Listeleri" belgesinden. DIKKAT: resmi belgeyle henuz
 * dogrulanmadi; 1B (e-Fatura) oncesi zorunlu kontrol. Liste resmi belgeyle birebir
 * dogrulanmadan yayina cikmaz (Step 3). Atolyelerde sik cikan kodlar.
 */
export const WITHHOLDING_CODES: GibCode[] = [
  {
    code: '601',
    label:
      'Yapım işleri ile bu işlerle birlikte ifa edilen mühendislik-mimarlık ve etüt-proje hizmetleri',
    defaultRate: 4,
  },
  {
    code: '602',
    label: 'Etüt, plan-proje, danışmanlık, denetim ve benzeri hizmetler',
    defaultRate: 9,
  },
  {
    code: '603',
    label:
      'Makine, teçhizat, demirbaş ve taşıtlara ait tadil, bakım ve onarım hizmetleri',
    defaultRate: 7,
  },
  { code: '604', label: 'Yemek servis hizmeti', defaultRate: 5 },
  { code: '605', label: 'Organizasyon hizmeti', defaultRate: 5 },
  { code: '606', label: 'İşgücü temin hizmetleri', defaultRate: 9 },
  { code: '608', label: 'Yapı denetim hizmetleri', defaultRate: 9 },
  { code: '612', label: 'Temizlik hizmeti', defaultRate: 9 },
  { code: '613', label: 'Çevre ve bahçe bakım hizmetleri', defaultRate: 9 },
  { code: '615', label: 'Baskı ve basım hizmetleri', defaultRate: 7 },
  { code: '616', label: 'Diğer hizmetler', defaultRate: 5 },
  {
    code: '617',
    label: 'Hurda metalden elde edilen külçe teslimleri',
    defaultRate: 7,
  },
  { code: '624', label: 'Yük taşımacılığı hizmeti', defaultRate: 2 },
  { code: '625', label: 'Ticari reklam hizmetleri', defaultRate: 3 },
  { code: '627', label: 'Demir-çelik ürünlerinin teslimi', defaultRate: 5 },
]

export const EXEMPTION_CODES: GibCode[] = [
  { code: '301', label: '11/1-a Mal ihracatı', defaultRate: null },
  { code: '302', label: '11/1-a Hizmet ihracatı', defaultRate: null },
  {
    code: '308',
    label: '13/a Deniz, hava ve demiryolu taşıma araçlarının teslimi',
    defaultRate: null,
  },
  { code: '311', label: '14/1 Uluslararası taşımacılık', defaultRate: null },
  {
    code: '317',
    label: '17/4-s Engellilerin eğitimleri için araç-gereç teslimleri',
    defaultRate: null,
  },
  { code: '350', label: 'Diğerleri', defaultRate: null },
]

export const SPECIAL_BASE_CODES: GibCode[] = [
  {
    code: '801',
    label: 'Milli Piyango, Spor Toto vb. oyunlar',
    defaultRate: null,
  },
  {
    code: '805',
    label: 'Külçe altın, gümüş ve platin teslimleri',
    defaultRate: null,
  },
  { code: '806', label: 'Sigara ve diğer tütün mamulleri', defaultRate: null },
  {
    code: '810',
    label: 'İkinci el motorlu kara taşıtı teslimleri',
    defaultRate: null,
  },
  { code: '812', label: 'Diğer özel matrah', defaultRate: null },
]
