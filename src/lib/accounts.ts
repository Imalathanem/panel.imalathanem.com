import type {
  AccountParty,
  AccountTone,
  AccountType,
  Currency,
  CurrencyTotals,
  TransactionType,
} from '@/types/account.types'
import { CURRENCIES, DEFAULT_CURRENCY } from '@/types/account.types'

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  musteri: 'Müşteri',
  tedarikci: 'Tedarikçi',
}

export const ACCOUNT_TONE_LABELS: Record<AccountTone, string> = {
  alacakli: 'Alacaklı',
  borclu: 'Borçlu',
  dengede: 'Dengede',
}

export const CURRENCY_LABELS: Record<Currency, string> = {
  TRY: 'Türk lirası (₺)',
  USD: 'ABD doları ($)',
  EUR: 'Euro (€)',
  GBP: 'İngiliz sterlini (£)',
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  tahsilat: 'Tahsilat',
  odeme: 'Ödeme',
  fatura: 'Fatura',
  iptal: 'İptal',
  alis_faturasi: 'Alış faturası',
  iade_satis: 'Satış iadesi',
  iade_alis: 'Alış iadesi',
  ters_kayit: 'İptal',
}

export function accountTone(party: Pick<AccountParty, 'balance'>): AccountTone {
  if (party.balance > 0) return 'alacakli'
  if (party.balance < 0) return 'borclu'
  return 'dengede'
}

export function accountToneToChip(
  tone: AccountTone,
): 'wait' | 'run' | 'ship' | 'ok' {
  if (tone === 'alacakli') return 'ok'
  if (tone === 'borclu') return 'run'
  return 'wait'
}

export function formatMoney(
  value: number,
  currency: Currency = DEFAULT_CURRENCY,
): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'TRY' ? 0 : 2,
  }).format(value)
}

/** @deprecated formatMoney(value, 'TRY') kullanın */
export function formatMoneyTr(value: number): string {
  return formatMoney(value, 'TRY')
}

export function formatAccountBalance(
  party: Pick<AccountParty, 'balance' | 'currency'>,
): string {
  return formatMoney(party.balance, party.currency)
}

/** Dashboard/rapor: para birimine göre net alacak özeti. */
export function formatNetBalances(
  receivable: CurrencyTotals,
  payable: CurrencyTotals,
): string {
  const parts: string[] = []

  for (const currency of CURRENCIES) {
    const net = (receivable[currency] ?? 0) - (payable[currency] ?? 0)
    if (net !== 0) {
      parts.push(formatMoney(net, currency))
    }
  }

  if (parts.length === 0) {
    return formatMoney(0, DEFAULT_CURRENCY)
  }

  return parts.join(' · ')
}

export function formatDateTimeTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** Pozitif bakiye = alacak. fatura/odeme +, tahsilat/iptal −. */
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
