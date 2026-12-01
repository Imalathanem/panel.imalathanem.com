import type { AuditAction, AuditEntity } from '@/types/audit.types'

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: 'Oluşturma',
  update: 'Güncelleme',
  delete: 'Silme',
  status: 'Durum değişikliği',
  movement: 'Stok hareketi',
  transaction: 'Cari hareketi',
  note: 'Not',
  upload: 'Dosya',
  quote: 'Teklif',
}

export const AUDIT_ENTITY_LABELS: Record<AuditEntity, string> = {
  customer: 'Cari',
  work_order: 'İş emri',
  stock: 'Stok',
  production: 'Üretim',
  shipment: 'Sevkiyat',
  user: 'Ekip',
  organization: 'Organizasyon',
  file: 'Dosya',
  invoice: 'Fatura',
  payment: 'Tahsilat/ödeme',
  cash_account: 'Kasa/banka hesabı',
}

/** Silme ve durum degisikligi goz cikarmali; digerleri sakin kalsin. */
export const AUDIT_ACTION_TONE: Record<
  AuditAction,
  'wait' | 'run' | 'ship' | 'ok'
> = {
  create: 'ok',
  update: 'ship',
  delete: 'run',
  status: 'ship',
  movement: 'wait',
  transaction: 'wait',
  note: 'wait',
  upload: 'wait',
  quote: 'ship',
}

/** Kaydin ait oldugu panel sayfasi; yoksa link verilmez. */
export function auditEntityPath(
  entity: AuditEntity,
  entityId: string | null,
): string | null {
  if (!entityId) return null

  // Uretim ve sevkiyatin ayri sayfasi yok; kayitlari linksiz gorunur.
  const base: Partial<Record<AuditEntity, string>> = {
    customer: '/cari',
    work_order: '/is-emirleri',
    stock: '/stok',
    invoice: '/cari/faturalar',
    cash_account: '/cari/kasa',
  }
  // Tahsilatin detay sayfasi yok; liste acilir.
  if (entity === 'payment') return '/cari/tahsilat'

  const prefix = base[entity]
  return prefix ? `${prefix}/${entityId}` : null
}
