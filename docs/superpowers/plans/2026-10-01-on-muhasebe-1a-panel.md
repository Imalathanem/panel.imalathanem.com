# Ön Muhasebe 1A (Panel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Panelde fatura kesme, tahsilat/ödeme, kasa/banka ve firma fatura bilgisi ekranlarını; cari ve iş emri ekranlarıyla bağlantılarını kurmak.

**Architecture:** Mevcut desen: `services/*.service.ts` (axios) + TanStack Query + react-hook-form/zod diyaloglar + Tailwind bileşenleri. Tutarlar API'de kuruş tam sayı; ekranda TL. Dönüşüm yalnız `lib/money.ts` ile yapılır. Fatura formundaki canlı toplam, API'deki `invoice-math.ts`'in birebir kopyası olan `lib/invoice-math.ts` ile hesaplanır (kesin değer sunucudan).

**Tech Stack:** React 19, Vite, TanStack Query 5, react-hook-form + zod 3, Tailwind 4, Vitest + Testing Library.

**Önkoşul:** `api.imalathanem.com/docs/superpowers/plans/2026-10-01-on-muhasebe-1a-api.md` tamamlanmış olmalı (uç adları ve yanıt şekilleri oradan).

**Spec:** `api.imalathanem.com/docs/superpowers/specs/2026-10-01-on-muhasebe-design.md` — Panel bölümü.

## Global Constraints

- Kod stili: tek tırnak, noktalı virgülsüz (`.prettierrc`). Yorumlar Türkçe. Arayüz metni Türkçe, sade.
- API'ye giden/gelen yeni tutarlar **kuruş**; formlarda TL girilir, `tlToKurus` ile gönderilir. Eski cari bakiyesi (`AccountParty.balance`) TL kalır.
- Yetki: muhasebe ekranları `RoleRoute roles={['owner','teklif']}` altında; firma fatura bilgisi kartı yalnız owner'a görünür.
- Rota kararı: muhasebe sayfaları mevcut `/cari` altına girer (`/cari/faturalar`, `/cari/tahsilat`, `/cari/kasa`). Böylece uygulamadaki tüm `/cari/:id` bağlantıları ve menü vurgusu bozulmaz; react-router statik segmentleri `:id`'den önce eşler.
- "Gelişmiş" alanlar (satır iskontosu, tevkifat, istisna, özel matrah, fatura türü) varsayılan **kapalı**dır.
- Testler: `npx vitest run <yol>`; tip: `npx tsc -b`; lint: `npx eslint <yollar>`; format: `npx prettier --write <yollar>` (yalnız dokunulan dosyalar).
- `src/components/work-orders/WorkOrderAccountingPanel.tsx` üzerinde kullanıcının commitlenmemiş değişikliği olabilir: Task 8'de dosyayı düzenlemeden önce `git diff` ile bak, yalnız kendi değişikliğini `git add -p` ile ekle.

## Dosya haritası

```
src/lib/money.ts (+test)                 kurus <-> TL, formatKurus
src/lib/invoice-math.ts (+test)          API kopyasi: computeInvoice
src/lib/invoice.ts                       etiketler, ton, birim/tur listeleri, GIB kodlari
src/types/invoice.types.ts               Invoice, InvoiceLine, totals, list params
src/types/cash.types.ts                  CashAccount, CashMovement
src/types/payment.types.ts               Payment, OpenInvoice
src/types/account.types.ts               yeni hareket tipleri + cari fatura alanlari
src/types/auth.types.ts                  Organization.billing
src/services/invoices|cash-accounts|payments.service.ts
src/services/organizations.service.ts    updateBilling
src/components/accounting/AccountingTabs.tsx
src/components/accounting/InvoiceStatusChip.tsx
src/components/accounting/PaymentDialog.tsx
src/components/accounting/CashAccountDialog.tsx, TransferDialog.tsx
src/components/accounting/InvoiceTotals.tsx
src/components/accounting/InvoiceLinesEditor.tsx
src/components/settings/BillingSettingsCard.tsx
src/pages/InvoicesPage.tsx, InvoiceFormPage.tsx, InvoiceDetailPage.tsx, InvoicePrintPage.tsx
src/pages/PaymentsPage.tsx, CashAccountsPage.tsx, CashAccountDetailPage.tsx
src/App.tsx, components/layout/nav-items.ts
src/pages/AccountDetailPage.tsx, AccountsPage.tsx, components/accounts/*
src/components/work-orders/WorkOrderAccountingPanel.tsx
src/pages/DashboardPage.tsx, src/lib/audit.ts
```

---

### Task 1: Tipler, para yardımcıları, servisler

**Files:**
- Create: `src/lib/money.ts`, `src/lib/money.test.ts`
- Create: `src/types/invoice.types.ts`, `src/types/cash.types.ts`, `src/types/payment.types.ts`
- Create: `src/services/invoices.service.ts`, `src/services/cash-accounts.service.ts`, `src/services/payments.service.ts`
- Modify: `src/types/account.types.ts`, `src/lib/accounts.ts`, `src/types/auth.types.ts`, `src/services/organizations.service.ts`

**Interfaces:**
- Produces:
  - `kurusToTl(kurus: number): number`, `tlToKurus(tl: number): number`, `formatKurus(kurus: number, currency?: Currency): string`
  - `invoicesService`: `list(params)`, `getById(id)`, `create(payload)`, `update(id, payload)`, `remove(id)`, `issue(id)`, `cancel(id)`
  - `cashAccountsService`: `list(archived?)`, `create(payload)`, `update(id, payload)`, `archive(id)`, `movements(id, params)`, `transfer(payload)`
  - `paymentsService`: `list(params)`, `create(payload)`, `allocate(id, allocations)`, `cancel(id)`, `openInvoices(customerId, direction)`
  - `organizationsService.updateBilling(payload: OrganizationBilling): Promise<Organization>`
  - Tipler: `Invoice`, `InvoiceLine`, `InvoiceLineInput`, `SaveInvoicePayload`, `InvoiceListParams`, `InvoiceTotals`, `CashAccount`, `CashMovement`, `Payment`, `OpenInvoice`, `CreatePaymentPayload`, `OrganizationBilling`

- [ ] **Step 1: Failing test — para**

`src/lib/money.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { formatKurus, kurusToTl, tlToKurus } from '@/lib/money'

describe('money', () => {
  it('TL -> kurus yuvarlar (kayan nokta hatasi yok)', () => {
    expect(tlToKurus(1250.5)).toBe(125050)
    expect(tlToKurus(0.1 + 0.2)).toBe(30)
    expect(tlToKurus(19.99)).toBe(1999)
  })

  it('kurus -> TL', () => {
    expect(kurusToTl(125050)).toBe(1250.5)
  })

  it('kurusu 2 haneli bicimler', () => {
    expect(formatKurus(125050)).toBe('₺1.250,50')
    expect(formatKurus(1000, 'EUR')).toBe('€10,00')
  })
})
```

- [ ] **Step 2: Kırmızı** — Run: `npx vitest run src/lib/money.test.ts` → FAIL.

- [ ] **Step 3: `src/lib/money.ts`**

```ts
import { DEFAULT_CURRENCY, type Currency } from '@/types/account.types'

/** Yeni muhasebe uclari tutarlari kurus tam sayi olarak tasir. */
export function kurusToTl(kurus: number): number {
  return kurus / 100
}

export function tlToKurus(tl: number): number {
  return Math.round(tl * 100)
}

/** Faturada kurus her zaman gorunur (cari bakiyedeki gibi yuvarlanmaz). */
export function formatKurus(
  kurus: number,
  currency: Currency = DEFAULT_CURRENCY,
): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(kurusToTl(kurus))
}
```

Run: `npx vitest run src/lib/money.test.ts` → PASS. (jsdom'un ICU çıktısında `₺` yerine `TRY` gelirse beklentiyi `formatKurus` çıktısının `toMatch(/1\.250,50/)` biçimine çevir.)

- [ ] **Step 4: Tipler**

`src/types/account.types.ts`:

```ts
export type TransactionType =
  | ManualTransactionType
  | 'iptal'
  | 'alis_faturasi'
  | 'iade_satis'
  | 'iade_alis'
  | 'ters_kayit'
```

`AccountParty`'ye `taxOffice: string; district: string; email: string; paymentTermDays: number | null;`; `CreateAccountInput`/`UpdateAccountInput`'a aynı alanları opsiyonel ekle.

`src/lib/accounts.ts` `TRANSACTION_TYPE_LABELS`'e:

```ts
  alis_faturasi: 'Alış faturası',
  iade_satis: 'Satış iadesi',
  iade_alis: 'Alış iadesi',
  ters_kayit: 'İptal',
```

ve `applyTransactionDelta`'yı API ile aynı yap:

```ts
const DECREASING_TYPES: readonly TransactionType[] = [
  'tahsilat',
  'iptal',
  'alis_faturasi',
  'iade_satis',
]

/** Pozitif bakiye = alacak. API'deki applyTransactionDelta ile ayni. */
export function applyTransactionDelta(
  balance: number,
  type: TransactionType,
  amount: number,
): number {
  return DECREASING_TYPES.includes(type) ? balance - amount : balance + amount
}
```

`src/types/auth.types.ts`:

```ts
export interface OrganizationBilling {
  legalName: string
  taxNumber: string
  taxOffice: string
  address: string
  district: string
  city: string
  phone: string
  email: string
  iban: string | null
  invoiceSeries: string
}
```

ve `Organization`'a `billing: OrganizationBilling | null`.

`src/types/invoice.types.ts`:

```ts
import type { Currency } from '@/types/account.types'

export type InvoiceDirection = 'satis' | 'alis'
export type InvoiceType = 'SATIS' | 'IADE' | 'TEVKIFAT' | 'ISTISNA' | 'OZELMATRAH'
export type InvoiceDocumentKind = 'ic' | 'efatura' | 'earsiv'
export type InvoiceStatus =
  | 'taslak'
  | 'kesildi'
  | 'gonderiliyor'
  | 'gonderildi'
  | 'kabul'
  | 'red'
  | 'hata'
  | 'iptal'
export type InvoiceUnit = 'C62' | 'KGM' | 'MTR' | 'MTK' | 'SET' | 'HUR' | 'DAY'
export type VatRate = 0 | 1 | 10 | 20
export type PaymentStatus = 'odenmedi' | 'kismi' | 'odendi'

export interface LineAmounts {
  gross: number
  lineDiscount: number
  generalDiscountShare: number
  net: number
  vatBase: number
  vat: number
  withholding: number
}

export interface InvoiceTotals {
  lineExtension: number
  discount: number
  taxBase: number
  vatByRate: { rate: number; base: number; vat: number }[]
  vat: number
  withholding: number
  payable: number
}

/** Formdan API'ye giden kalem; tutarlar kurus. */
export interface InvoiceLineInput {
  productId: string | null
  description: string
  quantity: number
  unit: InvoiceUnit
  unitPrice: number
  discountRate: number
  vatRate: VatRate
  vatExemptionCode: string | null
  withholdingCode: string | null
  withholdingRate: number | null
  specialBase: number | null
  specialBaseCode: string | null
}

export interface InvoiceLine extends InvoiceLineInput {
  id: string
  amounts: LineAmounts
}

export interface InvoiceParty {
  name: string
  taxNumber: string
  taxOffice: string
  address: string
  district: string
  city: string
  email: string
}

export interface Invoice {
  id: string
  direction: InvoiceDirection
  type: InvoiceType
  documentKind: InvoiceDocumentKind
  status: InvoiceStatus
  number: string | null
  customerId: string
  party: InvoiceParty
  issueDate: string
  dueDate: string | null
  currency: Currency
  exchangeRate: number | null
  lines: InvoiceLine[]
  discountTotal: number
  totals: InvoiceTotals
  paidAmount: number
  remaining: number
  paymentStatus: PaymentStatus
  overdue: boolean
  workOrderId: string | null
  quoteId: string | null
  refInvoiceId: string | null
  note: string | null
  issuedAt: string | null
  cancelledAt: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface SaveInvoicePayload {
  direction: InvoiceDirection
  type: InvoiceType
  customerId: string
  issueDate: string
  dueDate: string | null
  currency: Currency
  exchangeRate: number | null
  lines: InvoiceLineInput[]
  discountTotal: number
  workOrderId: string | null
  refInvoiceId: string | null
  note: string | null
}

export interface InvoiceListParams {
  page?: number
  pageSize?: number
  direction?: InvoiceDirection
  status?: InvoiceStatus
  customerId?: string
  workOrderId?: string
  paymentStatus?: PaymentStatus | 'gecikmis'
  from?: string
  to?: string
  search?: string
}
```

`src/types/cash.types.ts`:

```ts
import type { Currency } from '@/types/account.types'

export type CashAccountKind = 'kasa' | 'banka' | 'pos'
export type CashMovementType =
  | 'acilis'
  | 'tahsilat'
  | 'odeme'
  | 'virman_giris'
  | 'virman_cikis'
  | 'duzeltme'

export interface CashAccount {
  id: string
  kind: CashAccountKind
  name: string
  currency: Currency
  iban: string | null
  /** kurus */
  balance: number
  archived: boolean
  createdAt: string
}

export interface CashMovement {
  id: string
  accountId: string
  at: string
  type: CashMovementType
  /** kurus, isaretli */
  amount: number
  paymentId: string | null
  transferId: string | null
  note: string | null
  status: 'posted' | 'reversed'
  actorName: string
}

export interface CreateCashAccountPayload {
  kind: CashAccountKind
  name: string
  currency: Currency
  iban: string | null
  openingBalance: number
}

export interface TransferPayload {
  fromAccountId: string
  toAccountId: string
  amount: number
  date: string
  note: string | null
}
```

`src/types/payment.types.ts`:

```ts
import type { Currency } from '@/types/account.types'

export type PaymentDirection = 'tahsilat' | 'odeme'
export type PaymentMethod = 'nakit' | 'havale' | 'kart' | 'diger'

export interface Payment {
  id: string
  direction: PaymentDirection
  customerId: string
  customerName: string
  accountId: string
  method: PaymentMethod
  amount: number
  unallocated: number
  currency: Currency
  date: string
  allocations: { invoiceId: string; amount: number }[]
  note: string | null
  status: 'posted' | 'reversed'
  actorName: string
  createdAt: string
}

export interface OpenInvoice {
  id: string
  number: string | null
  issueDate: string
  dueDate: string | null
  payable: number
  remaining: number
  overdue: boolean
}

export interface CreatePaymentPayload {
  direction: PaymentDirection
  customerId: string
  accountId: string
  method: PaymentMethod
  amount: number
  date: string
  /** null: sunucu otomatik dagitir */
  allocations: { invoiceId: string; amount: number }[] | null
  note: string | null
}

export interface PaymentListParams {
  page?: number
  pageSize?: number
  customerId?: string
  accountId?: string
  direction?: PaymentDirection
}
```

- [ ] **Step 5: Servisler**

`src/services/invoices.service.ts`:

```ts
import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  Invoice,
  InvoiceListParams,
  SaveInvoicePayload,
} from '@/types/invoice.types'

export const invoicesService = {
  async list(params: InvoiceListParams = {}): Promise<Paginated<Invoice>> {
    const response = await apiClient.get<Paginated<Invoice>>('/invoices', { params })
    return response.data
  },

  async getById(id: string): Promise<Invoice> {
    const response = await apiClient.get<Invoice>(`/invoices/${id}`)
    return response.data
  },

  async create(payload: SaveInvoicePayload): Promise<Invoice> {
    const response = await apiClient.post<Invoice>('/invoices', payload)
    return response.data
  },

  async update(id: string, payload: SaveInvoicePayload): Promise<Invoice> {
    const response = await apiClient.patch<Invoice>(`/invoices/${id}`, payload)
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/invoices/${id}`)
  },

  async issue(id: string): Promise<Invoice> {
    const response = await apiClient.post<Invoice>(`/invoices/${id}/issue`)
    return response.data
  },

  async cancel(id: string): Promise<Invoice> {
    const response = await apiClient.post<Invoice>(`/invoices/${id}/cancel`)
    return response.data
  },
}
```

`src/services/cash-accounts.service.ts`:

```ts
import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CashAccount,
  CashMovement,
  CreateCashAccountPayload,
  TransferPayload,
} from '@/types/cash.types'

export const cashAccountsService = {
  async list(archived = false): Promise<CashAccount[]> {
    const response = await apiClient.get<CashAccount[]>('/cash-accounts', {
      params: archived ? { archived: 'true' } : {},
    })
    return response.data
  },

  async create(payload: CreateCashAccountPayload): Promise<CashAccount> {
    const response = await apiClient.post<CashAccount>('/cash-accounts', payload)
    return response.data
  },

  async update(id: string, payload: { name?: string; iban?: string | null }): Promise<CashAccount> {
    const response = await apiClient.patch<CashAccount>(`/cash-accounts/${id}`, payload)
    return response.data
  },

  async archive(id: string): Promise<void> {
    await apiClient.post(`/cash-accounts/${id}/archive`)
  },

  async movements(
    id: string,
    params: { page?: number; pageSize?: number } = {},
  ): Promise<Paginated<CashMovement>> {
    const response = await apiClient.get<Paginated<CashMovement>>(
      `/cash-accounts/${id}/movements`,
      { params },
    )
    return response.data
  },

  async transfer(payload: TransferPayload): Promise<void> {
    await apiClient.post('/cash-accounts/transfers', payload)
  },
}
```

`src/services/payments.service.ts`:

```ts
import { apiClient } from '@/lib/api'
import type { Paginated } from '@/types/auth.types'
import type {
  CreatePaymentPayload,
  OpenInvoice,
  Payment,
  PaymentDirection,
  PaymentListParams,
} from '@/types/payment.types'

export const paymentsService = {
  async list(params: PaymentListParams = {}): Promise<Paginated<Payment>> {
    const response = await apiClient.get<Paginated<Payment>>('/payments', { params })
    return response.data
  },

  async create(payload: CreatePaymentPayload): Promise<Payment> {
    const response = await apiClient.post<Payment>('/payments', payload)
    return response.data
  },

  async allocate(
    id: string,
    allocations: { invoiceId: string; amount: number }[],
  ): Promise<Payment> {
    const response = await apiClient.post<Payment>(`/payments/${id}/allocate`, {
      allocations,
    })
    return response.data
  },

  async cancel(id: string): Promise<Payment> {
    const response = await apiClient.post<Payment>(`/payments/${id}/cancel`)
    return response.data
  },

  async openInvoices(
    customerId: string,
    direction: PaymentDirection,
  ): Promise<OpenInvoice[]> {
    const response = await apiClient.get<OpenInvoice[]>('/payments/open-invoices', {
      params: { customerId, direction },
    })
    return response.data
  },
}
```

`organizations.service.ts`'e:

```ts
  async updateBilling(payload: OrganizationBilling): Promise<Organization> {
    const response = await apiClient.patch<Organization>(
      '/organizations/me/billing',
      payload,
    )
    return response.data
  },
```

- [ ] **Step 6: Tip/lint + commit**

```bash
npx tsc -b
npx prettier --write src/lib/money.ts src/lib/money.test.ts src/types src/services src/lib/accounts.ts
npx eslint src/lib src/types src/services
npx vitest run src/lib
git add src/lib/money.ts src/lib/money.test.ts src/types/invoice.types.ts src/types/cash.types.ts src/types/payment.types.ts src/types/account.types.ts src/types/auth.types.ts src/lib/accounts.ts src/services/invoices.service.ts src/services/cash-accounts.service.ts src/services/payments.service.ts src/services/organizations.service.ts
git commit -m "feat(panel): muhasebe tipleri, kurus yardimcilari ve servisler"
```

`tsc` cari test fikstürlerinde yeni zorunlu alanlar (`taxOffice` vb.) için hata verirse o fikstürlere `taxOffice: '', district: '', email: '', paymentTermDays: null` ekle ve aynı commit'e kat.

---

### Task 2: Fatura hesap kopyası ve fatura sabitleri

**Files:**
- Create: `src/lib/invoice-math.ts`, `src/lib/invoice-math.test.ts`
- Create: `src/lib/invoice.ts`

**Interfaces:**
- Produces:
  - `computeInvoice(lines: MathLine[], generalDiscount: number): { lines: LineAmounts[]; totals: InvoiceTotals }` — API ile birebir
  - `INVOICE_STATUS_LABELS`, `INVOICE_STATUS_TONE`, `INVOICE_TYPE_LABELS`, `INVOICE_UNIT_LABELS`, `INVOICE_UNITS`, `VAT_RATES`, `PAYMENT_STATUS_LABELS`, `PAYMENT_METHOD_LABELS`, `CASH_ACCOUNT_KIND_LABELS`, `CASH_MOVEMENT_LABELS`, `WITHHOLDING_CODES`, `EXEMPTION_CODES`, `SPECIAL_BASE_CODES`, `isIssued(status)`

- [ ] **Step 1: Test** — `src/lib/invoice-math.test.ts`, API'deki `src/common/invoice/invoice-math.spec.ts`'in `computeInvoice` bölümünün aynısı (Vitest importlarıyla):

```ts
import { describe, expect, it } from 'vitest'
import { computeInvoice, type MathLine } from '@/lib/invoice-math'

const line = (overrides: Partial<MathLine> = {}): MathLine => ({
  quantity: 1,
  unitPrice: 10000,
  discountRate: 0,
  vatRate: 20,
  withholdingRate: null,
  specialBase: null,
  ...overrides,
})

/** API'deki invoice-math.spec ile ayni vakalar: iki kopya ayrismasin. */
describe('computeInvoice (panel kopyasi)', () => {
  it('tek kalem', () => {
    expect(computeInvoice([line({ quantity: 2 })], 0).totals.payable).toBe(24000)
  })

  it('ondalik miktar', () => {
    expect(computeInvoice([line({ quantity: 1.5, unitPrice: 333 })], 0).lines[0]!.gross).toBe(500)
  })

  it('genel iskonto dagitimi', () => {
    const result = computeInvoice([line(), line({ unitPrice: 20000 })], 1000)
    expect(result.lines.map((l) => l.generalDiscountShare)).toEqual([333, 667])
  })

  it('genel iskonto toplamdan buyukse hata', () => {
    expect(() => computeInvoice([line()], 10001)).toThrow('Genel iskonto fatura tutarını aşamaz')
  })

  it('KDV kirilimi', () => {
    const result = computeInvoice([line({ vatRate: 20 }), line({ vatRate: 1 })], 0)
    expect(result.totals.vatByRate).toEqual([
      { rate: 1, base: 10000, vat: 100 },
      { rate: 20, base: 10000, vat: 2000 },
    ])
  })

  it('tevkifat', () => {
    expect(computeInvoice([line({ withholdingRate: 5 })], 0).totals.payable).toBe(11000)
  })

  it('ozel matrah', () => {
    expect(computeInvoice([line({ specialBase: 4000 })], 0).totals.payable).toBe(10800)
  })
})
```

- [ ] **Step 2: Kırmızı** — `npx vitest run src/lib/invoice-math.test.ts` → FAIL.

- [ ] **Step 3: Uygulama** — `src/lib/invoice-math.ts`: API'deki `src/common/invoice/invoice-math.ts` dosyasının `MathLine`, `computeInvoice` ve `roundKurus` kısımlarını kopyala (`validateInvoiceRules` hariç; form kuralları sunucudan hata olarak gelir). `LineAmounts`/`InvoiceTotals` tiplerini kendin tanımlama — `@/types/invoice.types`'tan import et. Dosya başına:

```ts
/**
 * api.imalathanem.com/src/common/invoice/invoice-math.ts kopyasi. Yalniz
 * formdaki canli onizleme icin; kesin tutar sunucudan gelir. Degisiklik iki
 * tarafta birlikte yapilir, testler ayni vakalari tasir.
 */
```

Kod stili: noktalı virgülsüz (prettier düzeltir).

Run → PASS.

- [ ] **Step 4: `src/lib/invoice.ts`**

```ts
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

export const INVOICE_STATUS_TONE: Record<InvoiceStatus, 'wait' | 'run' | 'ship' | 'ok'> = {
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

export const INVOICE_UNITS: InvoiceUnit[] = ['C62', 'KGM', 'MTR', 'MTK', 'SET', 'HUR', 'DAY']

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

const ISSUED: InvoiceStatus[] = ['kesildi', 'gonderiliyor', 'gonderildi', 'kabul', 'hata']

export function isIssued(status: InvoiceStatus): boolean {
  return ISSUED.includes(status)
}

export interface GibCode {
  code: string
  label: string
  defaultRate: number | null
}
```

`WITHHOLDING_CODES`, `EXEMPTION_CODES`, `SPECIAL_BASE_CODES` dizilerini API'deki doğrulanmış `src/common/invoice/gib-codes.ts`'ten birebir kopyala (API Task 2 Step 3'te resmi listeyle doğrulandı); başına kaynak yorumu koy.

- [ ] **Step 5: Commit**

```bash
npx prettier --write src/lib/invoice-math.ts src/lib/invoice-math.test.ts src/lib/invoice.ts
npx eslint src/lib && npx tsc -b
git add src/lib/invoice-math.ts src/lib/invoice-math.test.ts src/lib/invoice.ts
git commit -m "feat(panel): fatura hesap onizlemesi ve fatura etiketleri"
```

---

### Task 3: Firma fatura bilgileri ve cari kart alanları

**Files:**
- Create: `src/schemas/billing.schema.ts`, `src/components/settings/BillingSettingsCard.tsx`, `src/components/settings/BillingSettingsCard.test.tsx`
- Modify: `src/pages/SettingsPage.tsx`
- Modify: `src/schemas/account.schema.ts`, `src/components/accounts/NewAccountDialog.tsx`, `src/components/accounts/EditAccountDialog.tsx`, `src/components/dialogs.contract.test.tsx`

**Interfaces:**
- Consumes: `organizationsService.updateBilling`, `useAuth().setProfile`
- Produces: `<BillingSettingsCard />` (props yok; owner değilse `null` döner)

- [ ] **Step 1: Şema**

`src/schemas/billing.schema.ts`:

```ts
import { z } from 'zod'

export const billingSchema = z.object({
  legalName: z.string().trim().min(2, 'Unvan en az 2 karakter olmalı'),
  taxNumber: z.string().trim().regex(/^(\d{10}|\d{11})$/, 'VKN 10, TCKN 11 haneli olmalı'),
  taxOffice: z.string().trim().min(2, 'Vergi dairesi girin'),
  address: z.string().trim().min(5, 'Adres girin'),
  district: z.string().trim().max(100),
  city: z.string().trim().min(2, 'İl girin'),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(''), z.string().trim().email('Geçerli bir e-posta girin')]),
  iban: z.union([
    z.literal(''),
    z.string().trim().regex(/^TR\d{24}$/, 'IBAN TR ile başlayan 26 karakter olmalı'),
  ]),
  invoiceSeries: z.string().trim().regex(/^[A-Z]{3}$/, 'Seri 3 büyük harf olmalı (ör. IMA)'),
})

export type BillingFormValues = z.infer<typeof billingSchema>
```

- [ ] **Step 2: Failing test**

`src/components/settings/BillingSettingsCard.test.tsx` — mevcut `src/components/dialogs.contract.test.tsx` dosyasındaki render yardımcısını (QueryClientProvider + auth context sağlayıcı) ve `apiClient` adaptör taklidini nasıl kurduğuna bak, aynısını kullan. Test vakaları:

```ts
it('owner degilse hic gorunmez', ...)               // role 'teklif' → container bos
it('bos formda zorunlu alan hatalari', ...)         // "Kaydet" → 'Unvan en az 2 karakter olmalı'
it('gecerli formda PATCH /organizations/me/billing gider; bos IBAN null olur', ...)
  // body: { legalName:'Usta Metal Ltd.', taxNumber:'1234567890', taxOffice:'İkitelli',
  //         address:'Demirciler Sitesi', district:'', city:'İstanbul', phone:'', email:'',
  //         iban:null, invoiceSeries:'IMA' }
```

Run → FAIL (bileşen yok).

- [ ] **Step 3: Bileşen**

`src/components/settings/BillingSettingsCard.tsx`:

```tsx
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { billingSchema, type BillingFormValues } from '@/schemas/billing.schema'
import { organizationsService } from '@/services/organizations.service'

const EMPTY: BillingFormValues = {
  legalName: '',
  taxNumber: '',
  taxOffice: '',
  address: '',
  district: '',
  city: '',
  phone: '',
  email: '',
  iban: '',
  invoiceSeries: 'IMA',
}

/** Faturanin satici blogu. Eksikse fatura kesilemez; sunucu da reddeder. */
export function BillingSettingsCard() {
  const { profile, setProfile } = useAuth()
  const billing = profile?.organization.billing

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<BillingFormValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: billing ? { ...billing, iban: billing.iban ?? '' } : EMPTY,
  })

  const mutation = useMutation({
    mutationFn: (values: BillingFormValues) =>
      organizationsService.updateBilling({ ...values, iban: values.iban || null }),
    onSuccess: (organization) => {
      if (profile) setProfile({ ...profile, organization })
      reset(
        organization.billing
          ? { ...organization.billing, iban: organization.billing.iban ?? '' }
          : EMPTY,
      )
      toast.success('Fatura bilgileri kaydedildi')
    },
  })

  if (profile?.user.role !== 'owner') return null

  const field = (name: keyof BillingFormValues, label: string, extra = {}) => (
    <FormField
      id={`billing-${name}`}
      label={label}
      error={errors[name]?.message}
      {...register(name)}
      {...extra}
    />
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fatura bilgileri</CardTitle>
        <CardDescription>
          Kestiğiniz faturalarda satıcı olarak bu bilgiler yazılır.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
        >
          <div className="sm:col-span-2">{field('legalName', 'Unvan')}</div>
          {field('taxNumber', 'VKN / TCKN', { inputMode: 'numeric' })}
          {field('taxOffice', 'Vergi dairesi')}
          <div className="sm:col-span-2">{field('address', 'Adres')}</div>
          {field('district', 'İlçe')}
          {field('city', 'İl')}
          {field('phone', 'Telefon')}
          {field('email', 'E-posta', { type: 'email' })}
          {field('iban', 'IBAN (fatura altına yazılır)')}
          {field('invoiceSeries', 'Fatura seri öneki', { maxLength: 3 })}
          <div className="flex items-center justify-end gap-3 sm:col-span-2">
            <FormError error={mutation.error} />
            <Button type="submit" disabled={!isDirty || mutation.isPending}>
              {mutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
```

`FormField` `register`'ın `ref`'ini iletmiyorsa (fonksiyon bileşeni, React 19'da `ref` prop olarak geçer — sorun yok) ve `useAuth().setProfile` imzası farklıysa SettingsPage'deki kullanımına uy.

`SettingsPage.tsx`: süreç kartının altına `<BillingSettingsCard />` ekle.

Run: `npx vitest run src/components/settings` → PASS.

- [ ] **Step 4: Cari formlar**

`account.schema.ts` `createAccountSchema`'ya:

```ts
  taxOffice: z.string().trim().max(100, 'Vergi dairesi en fazla 100 karakter').optional(),
  district: z.string().trim().max(100, 'İlçe en fazla 100 karakter').optional(),
  email: z.union([z.literal(''), z.string().trim().email('Geçerli bir e-posta girin')]).optional(),
  paymentTermDays: z.coerce.number().int().min(0).max(365).optional().nullable(),
```

`NewAccountDialog` ve `EditAccountDialog`: mevcut opsiyonel alanların (şehir/adres/VKN) yanına aynı `Controller` + `FormField` deseniyle dört alan; vade alanı `type="number"`, etiketi "Varsayılan vade (gün)". Gövdeye `taxOffice`, `district`, `email`, `paymentTermDays` (boşsa `null`) ekle. Düzenlemede `defaultValues` cariden doldurulur.

`dialogs.contract.test.tsx` içindeki "cari: yeni opsiyonel alanlar gövdeye eksiksiz gider" testinin beklenen gövdesine dört alanı ekle; testi bu alanlar doldurularak da çalışacak şekilde güncelle.

- [ ] **Step 5: Yeşil + commit**

```bash
npx vitest run src/components
npx prettier --write src/schemas src/components/settings src/components/accounts src/pages/SettingsPage.tsx src/components/dialogs.contract.test.tsx
npx eslint src/schemas src/components src/pages && npx tsc -b
git add src/schemas/billing.schema.ts src/schemas/account.schema.ts src/components/settings src/components/accounts/NewAccountDialog.tsx src/components/accounts/EditAccountDialog.tsx src/components/dialogs.contract.test.tsx src/pages/SettingsPage.tsx
git commit -m "feat(panel): firma fatura bilgileri karti ve cari vergi alanlari"
```

---

### Task 4: Muhasebe menüsü, sekmeler ve rotalar

**Files:**
- Create: `src/components/accounting/AccountingTabs.tsx`, `src/components/accounting/AccountingTabs.test.tsx`
- Modify: `src/components/layout/nav-items.ts`, `src/App.tsx`, `src/pages/AccountsPage.tsx`
- Create (iskelet, sonraki task'lar doldurur): `src/pages/InvoicesPage.tsx`, `src/pages/InvoiceFormPage.tsx`, `src/pages/InvoiceDetailPage.tsx`, `src/pages/InvoicePrintPage.tsx`, `src/pages/PaymentsPage.tsx`, `src/pages/CashAccountsPage.tsx`, `src/pages/CashAccountDetailPage.tsx`

**Interfaces:**
- Produces: rotalar `/cari/faturalar`, `/cari/faturalar/yeni`, `/cari/faturalar/:id`, `/cari/faturalar/:id/duzenle`, `/cari/faturalar/:id/yazdir`, `/cari/tahsilat`, `/cari/kasa`, `/cari/kasa/:id`; `<AccountingTabs />`

- [ ] **Step 1: Failing test**

`src/components/accounting/AccountingTabs.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AccountingTabs />
    </MemoryRouter>,
  )

describe('AccountingTabs', () => {
  it('dort sekme', () => {
    renderAt('/cari')
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Cariler',
      'Faturalar',
      'Tahsilat / Ödeme',
      'Kasa & Banka',
    ])
  })

  it('alt sayfada dogru sekme secili', () => {
    renderAt('/cari/faturalar/abc')
    expect(screen.getByRole('link', { name: 'Faturalar' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Cariler' })).not.toHaveAttribute('aria-current')
  })

  it('cari detayinda Cariler secili', () => {
    renderAt('/cari/507f1f77bcf86cd799439011')
    expect(screen.getByRole('link', { name: 'Cariler' })).toHaveAttribute('aria-current', 'page')
  })
})
```

Run → FAIL.

- [ ] **Step 2: Bileşen**

```tsx
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/cari/faturalar', label: 'Faturalar' },
  { to: '/cari/tahsilat', label: 'Tahsilat / Ödeme' },
  { to: '/cari/kasa', label: 'Kasa & Banka' },
] as const

/** Muhasebe sayfalarinin ustundeki sekmeler. Cariler: diger sekmelere uymayan her /cari yolu. */
export function AccountingTabs() {
  const { pathname } = useLocation()
  const active = TABS.find((tab) => pathname.startsWith(tab.to))?.to ?? '/cari'
  const items = [{ to: '/cari', label: 'Cariler' }, ...TABS]

  return (
    <nav aria-label="Muhasebe" className="-mt-2 mb-2 border-b border-border">
      <ul className="flex gap-1 overflow-x-auto">
        {items.map((item) => {
          const isActive = item.to === active
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-block border-b-2 px-3 py-2 text-sm whitespace-nowrap',
                  isActive
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
```

Run → PASS.

- [ ] **Step 3: Menü ve rotalar**

`nav-items.ts`: `{ to: '/cari', label: 'Cari', icon: Wallet, roles: [...] }` → `label: 'Muhasebe'`.

Her yeni sayfa dosyasını şimdilik iskelet olarak oluştur (sonraki task'lar doldurur):

```tsx
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { PageHeader } from '@/components/PageHeader'

export function InvoicesPage() {
  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader title="Faturalar" />
    </div>
  )
}
```

(`InvoiceFormPage`, `InvoiceDetailPage`, `PaymentsPage`, `CashAccountsPage`, `CashAccountDetailPage` aynı; `InvoicePrintPage` sekmesiz ve `AppShell` dışında render edilir.)

`App.tsx`: diğer sayfalar gibi `lazy` import et; `RoleRoute roles={['owner','teklif']}` bloğunda `/cari` ve `/cari/:id` satırlarının **üstüne**:

```tsx
              <Route path="/cari/faturalar" element={<InvoicesPage />} />
              <Route path="/cari/faturalar/yeni" element={<InvoiceFormPage />} />
              <Route path="/cari/faturalar/:id" element={<InvoiceDetailPage />} />
              <Route path="/cari/faturalar/:id/duzenle" element={<InvoiceFormPage />} />
              <Route path="/cari/tahsilat" element={<PaymentsPage />} />
              <Route path="/cari/kasa" element={<CashAccountsPage />} />
              <Route path="/cari/kasa/:id" element={<CashAccountDetailPage />} />
```

Yazdırma sayfası kabuk (menü) olmadan açılmalı: `ProtectedRoute` içinde ama `AppShell` route'unun **dışında** `RoleRoute` ile:

```tsx
          <Route element={<RoleRoute roles={['owner', 'teklif']} />}>
            <Route path="/cari/faturalar/:id/yazdir" element={<InvoicePrintPage />} />
          </Route>
```

`AccountsPage.tsx` ve `AccountDetailPage.tsx`'te `PageHeader`'ın üstüne `<AccountingTabs />`.

- [ ] **Step 4: Commit**

```bash
npx prettier --write src/components/accounting src/components/layout/nav-items.ts src/App.tsx src/pages
npx eslint src && npx tsc -b && npx vitest run src/components/accounting
git add src/components/accounting src/components/layout/nav-items.ts src/App.tsx src/pages/AccountsPage.tsx src/pages/AccountDetailPage.tsx src/pages/InvoicesPage.tsx src/pages/InvoiceFormPage.tsx src/pages/InvoiceDetailPage.tsx src/pages/InvoicePrintPage.tsx src/pages/PaymentsPage.tsx src/pages/CashAccountsPage.tsx src/pages/CashAccountDetailPage.tsx
git commit -m "feat(panel): Muhasebe menusu, sekmeler ve rotalar"
```

---

### Task 5: Fatura listesi ve fatura formu

**Files:**
- Create: `src/components/accounting/InvoiceStatusChip.tsx`
- Create: `src/components/accounting/InvoiceTotals.tsx`
- Create: `src/components/accounting/InvoiceLinesEditor.tsx`
- Create: `src/schemas/invoice.schema.ts`
- Modify: `src/pages/InvoicesPage.tsx`, `src/pages/InvoiceFormPage.tsx`
- Test: `src/pages/InvoiceFormPage.test.tsx`

**Interfaces:**
- Consumes: `invoicesService`, `computeInvoice`, `tlToKurus`/`kurusToTl`/`formatKurus`, `CustomerPicker` (`value: {id,name} | null`), `INVOICE_*` sabitleri.
- Produces:
  - `invoiceFormSchema`, `InvoiceFormValues` (TL cinsinden form değerleri), `toPayload(values): SaveInvoicePayload`, `fromInvoice(invoice): InvoiceFormValues`
  - `<InvoiceStatusChip invoice={Invoice} />` — durum + (kesildiyse) ödeme durumu, gecikmişse kırmızı "Gecikmiş"
  - `<InvoiceTotals totals currency />`

- [ ] **Step 1: Form şeması ve dönüştürücüler**

`src/schemas/invoice.schema.ts`:

```ts
import { z } from 'zod'
import { tlToKurus, kurusToTl } from '@/lib/money'
import type { Invoice, SaveInvoicePayload } from '@/types/invoice.types'

const lineSchema = z.object({
  productId: z.string().nullable(),
  description: z.string().trim().min(1, 'Açıklama girin'),
  quantity: z.coerce.number().positive('Miktar 0’dan büyük olmalı'),
  unit: z.enum(['C62', 'KGM', 'MTR', 'MTK', 'SET', 'HUR', 'DAY']),
  /** TL */
  unitPrice: z.coerce.number().min(0, 'Fiyat negatif olamaz'),
  discountRate: z.coerce.number().min(0).max(100),
  vatRate: z.coerce.number().pipe(z.union([z.literal(0), z.literal(1), z.literal(10), z.literal(20)])),
  vatExemptionCode: z.string().nullable(),
  withholdingCode: z.string().nullable(),
  withholdingRate: z.coerce.number().int().min(1).max(10).nullable(),
  /** TL */
  specialBase: z.coerce.number().min(0).nullable(),
  specialBaseCode: z.string().nullable(),
})

export const invoiceFormSchema = z.object({
  direction: z.enum(['satis', 'alis']),
  type: z.enum(['SATIS', 'IADE', 'TEVKIFAT', 'ISTISNA', 'OZELMATRAH']),
  customer: z.object({ id: z.string(), name: z.string() }).nullable().refine(Boolean, 'Cari seçin'),
  issueDate: z.string().min(1, 'Tarih seçin'),
  dueDate: z.string(),
  currency: z.enum(['TRY', 'USD', 'EUR', 'GBP']),
  exchangeRate: z.coerce.number().positive().nullable(),
  lines: z.array(lineSchema).min(1, 'En az bir kalem ekleyin'),
  /** TL */
  discountTotal: z.coerce.number().min(0),
  workOrderId: z.string().nullable(),
  refInvoiceId: z.string().nullable(),
  note: z.string(),
})

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>
export type InvoiceLineFormValues = InvoiceFormValues['lines'][number]

export const emptyLine = (): InvoiceLineFormValues => ({
  productId: null,
  description: '',
  quantity: 1,
  unit: 'C62',
  unitPrice: 0,
  discountRate: 0,
  vatRate: 20,
  vatExemptionCode: null,
  withholdingCode: null,
  withholdingRate: null,
  specialBase: null,
  specialBaseCode: null,
})

export function toPayload(values: InvoiceFormValues): SaveInvoicePayload {
  return {
    direction: values.direction,
    type: values.type,
    customerId: values.customer!.id,
    issueDate: values.issueDate,
    dueDate: values.dueDate || null,
    currency: values.currency,
    exchangeRate: values.currency === 'TRY' ? null : values.exchangeRate,
    lines: values.lines.map((line) => ({
      ...line,
      unitPrice: tlToKurus(line.unitPrice),
      specialBase: line.specialBase === null ? null : tlToKurus(line.specialBase),
    })),
    discountTotal: tlToKurus(values.discountTotal),
    workOrderId: values.workOrderId,
    refInvoiceId: values.refInvoiceId,
    note: values.note.trim() || null,
  }
}

export function fromInvoice(invoice: Invoice): InvoiceFormValues {
  return {
    direction: invoice.direction,
    type: invoice.type,
    customer: { id: invoice.customerId, name: invoice.party.name },
    issueDate: invoice.issueDate.slice(0, 10),
    dueDate: invoice.dueDate?.slice(0, 10) ?? '',
    currency: invoice.currency,
    exchangeRate: invoice.exchangeRate,
    lines: invoice.lines.map((line) => ({
      productId: line.productId,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: kurusToTl(line.unitPrice),
      discountRate: line.discountRate,
      vatRate: line.vatRate,
      vatExemptionCode: line.vatExemptionCode,
      withholdingCode: line.withholdingCode,
      withholdingRate: line.withholdingRate,
      specialBase: line.specialBase === null ? null : kurusToTl(line.specialBase),
      specialBaseCode: line.specialBaseCode,
    })),
    discountTotal: kurusToTl(invoice.discountTotal),
    workOrderId: invoice.workOrderId,
    refInvoiceId: invoice.refInvoiceId,
    note: invoice.note ?? '',
  }
}
```

- [ ] **Step 2: Failing test**

`src/pages/InvoiceFormPage.test.tsx` — `dialogs.contract.test.tsx`'teki render + `apiClient` adaptör taklidi desenini kullan; `/cari/faturalar/yeni` rotasında `InvoiceFormPage` render et. Vakalar:

```ts
it('Gelismis kapaliyken tevkifat/iskonto kolonlari gorunmez, acinca gorunur', ...)
  // queryByLabelText('İskonto %') null; 'Gelişmiş' anahtarına tıkla; getAllByLabelText('İskonto %') var
it('canli toplam: 2 x 1.500,00 TL, %20 KDV -> Ödenecek ₺3.600,00', ...)
  // açıklama, miktar 2, birim fiyat 1500 yaz; getByText(/3\.600,00/) "Ödenecek" satırında
it('tevkifat kodu secilince tur TEVKIFAT olur', ...)
it('Taslak kaydet: POST /invoices kurus ile gider', ...)
  // body.lines[0].unitPrice === 150000, body.discountTotal === 0, body.customerId === seçilen id
it('Kes: once kaydeder sonra POST /invoices/:id/issue, detay sayfasina gider', ...)
```

Cari seçimi için `CustomerPicker` gerçek bileşen; adaptör `/customers` GET'ine tek cari döndürsün (`{ id:'c1', name:'Yapı A.Ş.', currency:'TRY', paymentTermDays: 30, ... }`).

Run → FAIL.

- [ ] **Step 3: `InvoiceTotals`**

```tsx
import { formatKurus } from '@/lib/money'
import type { Currency } from '@/types/account.types'
import type { InvoiceTotals as Totals } from '@/types/invoice.types'

export function InvoiceTotals({ totals, currency }: { totals: Totals; currency: Currency }) {
  const row = (label: string, value: number, strong = false) => (
    <div className={`flex justify-between gap-6 ${strong ? 'border-t border-border pt-2 text-base font-semibold' : ''}`}>
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className="mono">{formatKurus(value, currency)}</dd>
    </div>
  )

  return (
    <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
      {row('Ara toplam', totals.lineExtension)}
      {totals.discount > 0 ? row('İskonto', -totals.discount) : null}
      {row('Matrah', totals.taxBase)}
      {totals.vatByRate.map((group) => (
        <div key={group.rate}>{row(`KDV %${group.rate}`, group.vat)}</div>
      ))}
      {totals.withholding > 0 ? row('Tevkifat', -totals.withholding) : null}
      {row('Ödenecek', totals.payable, true)}
    </dl>
  )
}
```

- [ ] **Step 4: `InvoiceStatusChip`**

```tsx
import { StatusChip } from '@/components/ui/status-chip'
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_TONE, isIssued, PAYMENT_STATUS_LABELS } from '@/lib/invoice'
import type { Invoice } from '@/types/invoice.types'

export function InvoiceStatusChip({ invoice }: { invoice: Invoice }) {
  if (!isIssued(invoice.status)) {
    return <StatusChip tone={INVOICE_STATUS_TONE[invoice.status]}>{INVOICE_STATUS_LABELS[invoice.status]}</StatusChip>
  }
  if (invoice.overdue) {
    return <StatusChip tone="run">Gecikmiş</StatusChip>
  }
  const tone = invoice.paymentStatus === 'odendi' ? 'ok' : invoice.paymentStatus === 'kismi' ? 'ship' : 'wait'
  return <StatusChip tone={tone}>{PAYMENT_STATUS_LABELS[invoice.paymentStatus]}</StatusChip>
}
```

- [ ] **Step 5: `InvoiceLinesEditor`**

`react-hook-form`'un `useFieldArray`'i ile; props: `control`, `register`, `errors`, `advanced: boolean`, `amounts: LineAmounts[] | null`, `currency`. Masaüstünde tablo, mobilde (`sm:` altında) her kalem kart. Kolonlar (sırayla): Açıklama, Miktar, Birim (`Select`, `INVOICE_UNIT_LABELS`), Birim fiyat (TL, `step="0.01"`), KDV (`Select`, `VAT_RATES` → `%20`…), [advanced: İskonto %, Tevkifat (`Select`: "Yok" + `WITHHOLDING_CODES` `kod — etiket`; seçilince `withholdingRate` kodun `defaultRate`'iyle `setValue` edilir), İstisna kodu (yalnız KDV %0 satırında), Özel matrah TL + kodu (yalnız tür `OZELMATRAH` iken)], Tutar (`amounts[i].net` → `formatKurus`), sil düğmesi (tek kalem kalmışsa pasif). Altta "+ Kalem ekle" (`append(emptyLine())`). Her input'un erişilebilir etiketi var (`aria-label` ya da görünür `Label`): testler `getAllByLabelText('İskonto %')` ile arar.

- [ ] **Step 6: `InvoiceFormPage`**

Akış:
- `useParams().id` varsa düzenleme: `invoicesService.getById` → `reset(fromInvoice(invoice))`; fatura taslak değilse detay sayfasına `Navigate`.
- Yeni: `useSearchParams` ile `?direction=alis`, `?customerId=..&customerName=..`, `?workOrderId=..` ön doldurma. Varsayılanlar: `direction 'satis'`, `type 'SATIS'`, `issueDate` bugün (`yyyy-mm-dd`), `currency 'TRY'`, `lines [emptyLine()]`, `discountTotal 0`, `note ''`.
- Cari seçilince: `accountsService.getById(id)` ile `currency` set edilir ve `paymentTermDays` varsa `dueDate` = `issueDate + gün` (kullanıcı elle değiştirmediyse).
- Canlı toplam: `useWatch({ control, name: ['lines', 'discountTotal'] })` → kuruşa çevirip `computeInvoice`'a ver; `RangeError` yakalanırsa toplam kartının yerine hata metni.
- Tevkifat kodlu satır varsa ve tür `SATIS` ise `type`'ı `TEVKIFAT` yap; hiç kalmazsa `SATIS`'e döndür (`useEffect`).
- "Gelişmiş" anahtarı (`<label><input type="checkbox" role="switch">Gelişmiş</label>`): açıkken fatura türü `Select`'i, genel iskonto (TL), iade için "İade edilen fatura" seçimi (`invoicesService.list({ customerId, direction: karşı yön, status: 'kesildi' })`), döviz kuru (TRY değilse her zaman görünür) gösterilir. Düzenlenen faturada gelişmiş alan doluysa anahtar açık başlar.
- Düğmeler: "Taslak kaydet" (create/update → `navigate('/cari/faturalar/' + id)`), "Kes" (kaydet → `invoicesService.issue(id)` → toast "Fatura kesildi" → detay). "Kes" öncesi `ConfirmDialog` ("Kesilen fatura düzenlenemez. Devam edilsin mi?"). Sunucu hatası `FormError` ile formun altında; firma bilgisi eksik hatasında yanına `/ayarlar` bağlantısı.
- Başarılı yazmalarda `['invoices']` ve `['accounts']` sorgularını invalidate et.

- [ ] **Step 7: `InvoicesPage`**

- `AccountingTabs`, `PageHeader title="Faturalar"` + eylemler: "Yeni satış faturası" (`/cari/faturalar/yeni`), "Alış faturası gir" (`?direction=alis`).
- Filtre satırı (tek satır, `flex-wrap`): yön (`Hepsi/Satış/Alış`), ödeme durumu (`Hepsi/Ödenmedi/Kısmi/Ödendi/Gecikmiş`), durum (`Hepsi/Taslak/Kesildi/İptal`), arama (numara/cari, `useDebouncedValue`). Filtreler URL `searchParams`'ta tutulur.
- `useQuery(['invoices','list',params], () => invoicesService.list(params))` + `QueryState` + `Pagination`.
- Tablo: No (taslaksa "Taslak", bağlantı detaya), Cari, Tarih, Vade (gecikmişse kırmızı), Tutar (`formatKurus(totals.payable)`), Kalan (`remaining`), Durum (`InvoiceStatusChip`). Mobilde kart listesi (`WorkOrderCard` deseni gibi `sm:hidden`).
- Boş durum: `EmptyState` "Henüz fatura yok" + "İlk faturayı kes" düğmesi.

- [ ] **Step 8: Yeşil + commit**

```bash
npx vitest run src/pages/InvoiceFormPage.test.tsx
npx prettier --write src/components/accounting src/schemas/invoice.schema.ts src/pages/InvoicesPage.tsx src/pages/InvoiceFormPage.tsx src/pages/InvoiceFormPage.test.tsx
npx eslint src && npx tsc -b
git add src/components/accounting src/schemas/invoice.schema.ts src/pages/InvoicesPage.tsx src/pages/InvoiceFormPage.tsx src/pages/InvoiceFormPage.test.tsx
git commit -m "feat(panel): fatura listesi ve canli toplamli fatura formu"
```

---

### Task 6: Fatura detayı, iptal ve yazdırma

**Files:**
- Modify: `src/pages/InvoiceDetailPage.tsx`, `src/pages/InvoicePrintPage.tsx`
- Create: `src/components/accounting/InvoiceDocument.tsx` (detay ve yazdırmanın ortak belge görünümü)
- Test: `src/pages/InvoiceDetailPage.test.tsx`

**Interfaces:**
- Consumes: `invoicesService.getById/cancel/remove`, `paymentsService.list({ customerId })`, `useAuth().profile.organization.billing`
- Produces: `<InvoiceDocument invoice seller={OrganizationBilling | null} />`

- [ ] **Step 1: Failing test**

`InvoiceDetailPage.test.tsx` vakaları:

```ts
it('taslakta Duzenle ve Sil var, Iptal yok', ...)
it('kesilmiste Tahsilat al ve Iptal var; odenmisse Tahsilat al yok', ...)
it('iptal onayi -> POST /invoices/:id/cancel, durum Iptal', ...)
it('kalan tutar ve odeme durumu gorunur', ...)  // remaining 100000 -> "Kalan ₺1.000,00"
```

Run → FAIL.

- [ ] **Step 2: `InvoiceDocument`**

Belge düzeni (A4'e sığar, `print:` sınıflarıyla gölge/kenarlık kalkar):
- Üst: solda satıcı (`seller.legalName`, adres, `VD: taxOffice · VKN: taxNumber`), sağda "FATURA" başlığı, tür etiketi (Satış değilse), No (`number ?? 'TASLAK'`), Tarih, Vade.
- Alıcı bloğu (`invoice.party`).
- Kalem tablosu: Sıra, Açıklama, Miktar + birim, Birim fiyat, İskonto % (herhangi satırda > 0 ise kolon), KDV %, Tevkifat (varsa `kod x/10`), Tutar (`amounts.net`).
- `InvoiceTotals`.
- Not, IBAN (`seller.iban`), iç kayıtta altta küçük yazı: "Bu belge İmalathanem'de oluşturulmuş iç kayıttır; e-Fatura değildir."

- [ ] **Step 3: `InvoiceDetailPage`**

- `AccountingTabs`; başlık: `Fatura ${number ?? 'taslağı'}` + `InvoiceStatusChip`.
- Eylemler (durum ve `remaining`'e göre):
  - taslak: "Düzenle" (`/duzenle`), "Kes" (Task 5 ile aynı onay + `issue`), "Sil" (`ConfirmDialog` → `remove` → listeye dön).
  - kesildi: "Tahsilat al" / alış ise "Ödeme yap" (`remaining > 0` ise; `PaymentDialog` Task 7'de — bu task'ta düğme görünür ama diyalog Task 7'de bağlanır; şimdilik `/cari/tahsilat?invoiceId=` bağlantısı), "Yazdır" (`/yazdir`, yeni sekme), "İptal" (`ConfirmDialog`: "Fatura iptal edilecek ve cari bakiyeden düşülecek." → `cancel`). İptal hatası (bağlı tahsilat var) toast ile.
  - iptal: yalnız "Yazdır".
- Sağ sütun (lg): Ödeme özeti (Ödenecek, Ödenen, Kalan), "Bu faturaya bağlı tahsilatlar" listesi (`paymentsService.list({ customerId })` sonucunu `allocations.invoiceId === id` ile süz; tarih, hesap yöntemi, tutar), iş emri bağlantısı (`workOrderId` varsa `/is-emirleri/:id`), cari bağlantısı.
- Sol: `InvoiceDocument`.

- [ ] **Step 4: `InvoicePrintPage`**

`InvoiceDocument`'i tam sayfa render eder; veri yüklenince `useEffect` ile bir kez `window.print()`. Ekranda üstte "Yazdır" ve "Kapat" (`window.close()`) düğmeleri `print:hidden`.

- [ ] **Step 5: Yeşil + commit**

```bash
npx vitest run src/pages/InvoiceDetailPage.test.tsx
npx prettier --write src/pages/InvoiceDetailPage.tsx src/pages/InvoiceDetailPage.test.tsx src/pages/InvoicePrintPage.tsx src/components/accounting/InvoiceDocument.tsx
npx eslint src && npx tsc -b
git add src/pages/InvoiceDetailPage.tsx src/pages/InvoiceDetailPage.test.tsx src/pages/InvoicePrintPage.tsx src/components/accounting/InvoiceDocument.tsx
git commit -m "feat(panel): fatura detayi, iptal ve yazdirma"
```

---

### Task 7: Tahsilat/ödeme diyaloğu ve listesi

**Files:**
- Create: `src/components/accounting/PaymentDialog.tsx`, `src/components/accounting/PaymentDialog.test.tsx`
- Create: `src/lib/allocation.ts`, `src/lib/allocation.test.ts`
- Modify: `src/pages/PaymentsPage.tsx`, `src/pages/InvoiceDetailPage.tsx`

**Interfaces:**
- Consumes: `paymentsService`, `cashAccountsService.list`, `accountsService.list`
- Produces:
  - `autoAllocate(amount, open: OpenInvoice[]): { invoiceId: string; amount: number }[]` — API `allocation.ts` ile aynı sıralama (önizleme için)
  - `<PaymentDialog open onOpenChange direction customer?={ id, name } invoiceId? />` — `customer` verilmezse diyalogda `CustomerPicker` gösterilir; `invoiceId` verilirse yalnız o fatura seçili gelir.

- [ ] **Step 1: `allocation.ts` + test**

API'deki `src/payments/allocation.ts` ve `allocation.spec.ts`'i kopyala; `OpenInvoice` olarak `@/types/payment.types`'ı kullan (tarihler string → karşılaştırmada `new Date(...)`). Test vakaları API'dekilerle aynı üç vaka. Run → PASS.

- [ ] **Step 2: Failing test — diyalog**

`PaymentDialog.test.tsx` vakaları:

```ts
it('hesaplar yuklenir, varsayilan ilk aktif hesap secili', ...)
it('tutar girince acik faturalar en eski vadeden dagitilmis gosterilir', ...)
  // open: [{id:'a', remaining:10000, dueDate:'2026-09-15'}, {id:'b', remaining:20000, dueDate:'2026-10-15'}]
  // tutar 150 -> 'a' satırında ₺100,00, 'b' satırında ₺50,00, "Boşta kalan" yok
it('fazla tutar "Avans olarak cari bakiyede kalır" uyarisi', ...)
it('Kaydet: dagitima dokunulmadiysa allocations null gider; elle degistiyse dizi gider', ...)
it('invoiceId verilince yalniz o faturaya, kalan kadar tutarla acilir', ...)
```

Run → FAIL.

- [ ] **Step 3: `PaymentDialog`**

Alanlar: (cari yoksa) `CustomerPicker`; Hesap (`Select`, `cashAccountsService.list()`; cari para birimiyle aynı olanlar; seçimi `localStorage` `imalathanem.lastCashAccount`'ta hatırla — try/catch); Yöntem (`PAYMENT_METHOD_LABELS`, kasa seçiliyse varsayılan nakit, banka → havale, POS → kart); Tutar (TL); Tarih (bugün); Not.

Altında "Faturalara dağıtım" bölümü: `paymentsService.openInvoices(customerId, direction)`; her satır: No, vade (gecikmişse kırmızı), kalan, dağıtılan TL input (varsayılan `autoAllocate` önizlemesi; kullanıcı değiştirirse `manual = true`). Toplam dağıtılan > tutar ise hata metni ve Kaydet pasif. Boşta kalan > 0 ise "₺X avans olarak cari bakiyede kalır." bilgisi.

Gönderim: `paymentsService.create({ direction, customerId, accountId, method, amount: tlToKurus(amount), date, allocations: manual ? satırlar(>0, kuruş) : null, note })`. Başarıda `['payments']`, `['invoices']`, `['accounts']`, `['cash-accounts']` invalidate; toast "Tahsilat kaydedildi" / "Ödeme kaydedildi"; kapat.

Başlık: tahsilat → "Tahsilat al", ödeme → "Ödeme yap".

- [ ] **Step 4: `PaymentsPage`**

- `AccountingTabs`, başlık "Tahsilat / Ödeme", eylemler "Tahsilat al" ve "Ödeme yap" (`PaymentDialog` carisiz açılır).
- Filtre: yön, hesap (`cashAccountsService.list(true)`).
- Tablo: Tarih, Cari (`customerName`, bağlantı `/cari/:customerId`), Hesap adı (hesap listesinden eşle), Yön, Yöntem, Tutar, Boşta kalan (>0 ise "Avans ₺X" + "Faturaya bağla" — `allocate` için `PaymentDialog` değil küçük bir `AllocateDialog`: açık faturalar + tutar inputları → `paymentsService.allocate`), Durum (iptal ise üstü çizili).
- Satır menüsü: "İptal et" (`ConfirmDialog` "Kasa ve cari hareketleri geri alınacak." → `cancel`).

- [ ] **Step 5: Fatura detayına bağla**

`InvoiceDetailPage`'deki geçici bağlantıyı `PaymentDialog` ile değiştir: `direction = invoice.direction === 'satis' ? 'tahsilat' : 'odeme'`, `customer = { id: invoice.customerId, name: invoice.party.name }`, `invoiceId = invoice.id`.

- [ ] **Step 6: Yeşil + commit**

```bash
npx vitest run src/lib/allocation.test.ts src/components/accounting
npx prettier --write src/lib/allocation.ts src/lib/allocation.test.ts src/components/accounting src/pages/PaymentsPage.tsx src/pages/InvoiceDetailPage.tsx
npx eslint src && npx tsc -b
git add src/lib/allocation.ts src/lib/allocation.test.ts src/components/accounting src/pages/PaymentsPage.tsx src/pages/InvoiceDetailPage.tsx
git commit -m "feat(panel): tahsilat/odeme diyalogu, otomatik dagitim onizlemesi ve liste"
```

---

### Task 8: Kasa & Banka ekranları

**Files:**
- Create: `src/components/accounting/CashAccountDialog.tsx`, `src/components/accounting/TransferDialog.tsx`
- Modify: `src/pages/CashAccountsPage.tsx`, `src/pages/CashAccountDetailPage.tsx`
- Test: `src/pages/CashAccountsPage.test.tsx`

**Interfaces:**
- Consumes: `cashAccountsService`
- Produces: `<CashAccountDialog open onOpenChange account? />` (yeni/düzenle), `<TransferDialog open onOpenChange accounts />`

- [ ] **Step 1: Failing test**

```ts
it('hesap kartlari bakiyeyle listelenir; toplam para birimine gore', ...)
  // [{Kasa TRY 125050}, {Ziraat TRY 500000}] -> "Toplam ₺6.250,50"
it('yeni hesap: acilis bakiyesi kurus gider', ...)   // 1000 TL -> openingBalance 100000
it('virman: ayni hesap secilemez, farkli para birimi listede yok', ...)
it('bakiyesi olan hesapta Arsivle pasif', ...)
```

Run → FAIL.

- [ ] **Step 2: Diyaloglar**

`CashAccountDialog`: tür (Kasa/Banka/POS — düzenlemede kilitli), ad, para birimi (düzenlemede kilitli), IBAN (yalnız banka), açılış bakiyesi TL (yalnız yeni). Gönderim kuruş.

`TransferDialog`: çıkış hesabı, giriş hesabı (çıkışla aynı para birimli ve farklı olanlar), tutar TL, tarih, not. `cashAccountsService.transfer`.

- [ ] **Step 3: Sayfalar**

`CashAccountsPage`: `AccountingTabs`, başlık "Kasa & Banka", eylemler "Yeni hesap", "Virman". Para birimine göre toplam satırı. Kartlar (grid): ikon (kasa: `Wallet`, banka: `Landmark`, pos: `CreditCard`), ad, tür, bakiye (`formatKurus`, negatifse kırmızı), IBAN son 4; karta tıklayınca `/cari/kasa/:id`. Altta "Arşivlenmiş hesapları göster" anahtarı.

`CashAccountDetailPage`: başlık hesap adı + bakiye; eylemler "Düzenle", "Arşivle" (bakiye ≠ 0 ise pasif + `title` açıklaması). Hareket tablosu (`movements`, sayfalı): Tarih, Tür (`CASH_MOVEMENT_LABELS`), Açıklama (`note`), Giriş / Çıkış (iki kolon, işarete göre), Kim. İptal edilmiş hareket satırı soluk + üstü çizili.

- [ ] **Step 4: Yeşil + commit**

```bash
npx vitest run src/pages/CashAccountsPage.test.tsx
npx prettier --write src/components/accounting src/pages/CashAccountsPage.tsx src/pages/CashAccountDetailPage.tsx src/pages/CashAccountsPage.test.tsx
npx eslint src && npx tsc -b
git add src/components/accounting src/pages/CashAccountsPage.tsx src/pages/CashAccountDetailPage.tsx src/pages/CashAccountsPage.test.tsx
git commit -m "feat(panel): kasa/banka hesaplari, hareket ekstresi ve virman"
```

---

### Task 9: Cari, iş emri, dashboard ve denetim bağlantıları

**Files:**
- Modify: `src/pages/AccountDetailPage.tsx`, `src/components/accounts/AddTransactionDialog.tsx`, `src/schemas/account.schema.ts`, `src/types/account.types.ts`
- Modify: `src/components/work-orders/WorkOrderAccountingPanel.tsx`
- Modify: `src/pages/DashboardPage.tsx`, `src/lib/audit.ts`
- Test: `src/pages/AccountDetailPage.test.tsx` (yeni), mevcut audit/dashboard testleri

**Interfaces:**
- Consumes: `PaymentDialog`, `invoicesService.list`, `InvoiceStatusChip`

- [ ] **Step 1: Cari detayı**

- Eylemlere "Tahsilat al" (müşteri) / "Ödeme yap" (tedarikçi) — `PaymentDialog` cari önceden seçili; "Fatura kes" (`/cari/faturalar/yeni?customerId=..&customerName=..`; tedarikçide "Alış faturası gir" `&direction=alis`).
- Yeni bölüm "Açık faturalar": `invoicesService.list({ customerId, pageSize: 50 })` sonucunu `isIssued(status) && remaining > 0` ile süz; No, vade, kalan, `InvoiceStatusChip`. Boşsa "Açık fatura yok."
- Mevcut "Hareket ekle" düğmesi kalır ama `AddTransactionDialog` artık yalnız **düzeltme** amaçlıdır: `TRANSACTION_TYPES` seçeneklerinden `fatura` kaldırılır (`account.types.ts`: `TRANSACTION_TYPES = ['tahsilat', 'odeme'] as const`), diyalog açıklaması "Kasa hesabına bağlı olmayan elle düzeltme kaydı. Normal tahsilat için 'Tahsilat al'ı kullanın." Düğme etiketi "Elle düzeltme".

Test (`AccountDetailPage.test.tsx`): açık faturalar listelenir; "Tahsilat al" diyaloğu cari seçili açılır; "Elle düzeltme" türlerinde "Fatura" yok.

- [ ] **Step 2: İş emri muhasebe paneli**

Önce `git diff src/components/work-orders/WorkOrderAccountingPanel.tsx` ile kullanıcı değişikliği var mı bak (Global Constraints). Panele "Faturalar" alt bölümü: `invoicesService.list({ workOrderId })` (API `ListInvoicesDto.workOrderId` destekliyor). Her fatura: No/Taslak, tutar, `InvoiceStatusChip`, bağlantı. Eylemler: taslak varsa "Faturayı gözden geçir ve kes" (`/cari/faturalar/:id/duzenle`); hiç fatura yoksa "Fatura kes" (`/cari/faturalar/yeni?workOrderId=..&customerId=..&customerName=..`); kesilmiş ve kalan > 0 ise "Tahsilat al" (`PaymentDialog` + `invoiceId`). Mevcut `AddTransactionDialog` kullanımı kaldırılır (düzeltme cari detayından yapılır).

`InvoiceFormPage` `?workOrderId` ile açıldığında `workOrderId` alanını doldurur (Task 5'te var).

- [ ] **Step 3: Dashboard**

`DashboardPage`'de mali rol (`canSeeMoney`) için operasyon kutuları satırına:

```tsx
const overdueInvoicesQuery = useQuery({
  queryKey: ['invoices', 'list', { paymentStatus: 'gecikmis', direction: 'satis', pageSize: 1 }],
  queryFn: () => invoicesService.list({ paymentStatus: 'gecikmis', direction: 'satis', pageSize: 1 }),
  enabled: canSeeMoney,
})
```

ve `StatTile label="Vadesi geçen fatura" value={overdueInvoicesQuery.data?.total ?? 0} icon={Receipt} hint="Tahsil edilmemiş"` — kutu `/cari/faturalar?paymentStatus=gecikmis`'e bağlantı (kutuyu `Link` ile sar). Grid sütun sayısını 4'e çıkar (`lg:grid-cols-4`).

- [ ] **Step 4: Denetim etiketleri**

`src/lib/audit.ts` ve `src/types/audit.types.ts`: varlıklara `invoice: 'Fatura'`, `payment: 'Tahsilat/ödeme'`, `cash_account: 'Kasa/banka hesabı'`; rota haritasına `invoice: '/cari/faturalar'`, `payment: '/cari/tahsilat'`, `cash_account: '/cari/kasa'` (dosyadaki mevcut biçime uy: id ekleniyorsa ekle; ödeme için detay sayfası olmadığından id eklenmez).

- [ ] **Step 5: Tam doğrulama**

```bash
npx vitest run
npx tsc -b
npx eslint .
npm run build
```

Expected: hepsi temiz. Tam suite'te yük kaynaklı zaman aşımı olursa ilgili dosyayı tek başına çalıştır, sonucu raporla.

- [ ] **Step 6: Commit**

```bash
npx prettier --write src/pages/AccountDetailPage.tsx src/pages/AccountDetailPage.test.tsx src/components/accounts/AddTransactionDialog.tsx src/schemas/account.schema.ts src/types/account.types.ts src/pages/DashboardPage.tsx src/lib/audit.ts src/types/audit.types.ts
git add src/pages/AccountDetailPage.tsx src/pages/AccountDetailPage.test.tsx src/components/accounts/AddTransactionDialog.tsx src/schemas/account.schema.ts src/types/account.types.ts src/pages/DashboardPage.tsx src/lib/audit.ts src/types/audit.types.ts
git add -p src/components/work-orders/WorkOrderAccountingPanel.tsx
git commit -m "feat(panel): cari, is emri ve dashboard muhasebe baglantilari"
```

- [ ] **Step 7: Elle uçtan uca kontrol (çalışan API ile)**

`npm run dev` (panel) + yerel API. Sırayla dene ve sonucu raporla:
1. Ayarlar → Fatura bilgileri kaydet.
2. Yeni satış faturası: 2 kalem, biri %10 KDV; Gelişmiş'i aç, tevkifat seç → tür Tevkifatlı oldu mu; toplamlar doğru mu; Kes.
3. Cari bakiyesi faturanın ödenecek tutarı kadar arttı mı.
4. Tahsilat al: tutarın yarısı → fatura "Kısmi ödendi", kasa bakiyesi arttı mı.
5. Tahsilatı iptal et → fatura "Ödenmedi", kasa ve cari geri döndü mü.
6. Faturayı iptal et → cari bakiye geri döndü mü.
7. İş emrinde teklif onayla → muhasebe panelinde taslak fatura göründü mü; kes.
8. Kasa → bankaya virman; iki bakiye doğru mu.
9. Mobil genişlikte (375px) fatura formu ve listesi taşmıyor mu.
