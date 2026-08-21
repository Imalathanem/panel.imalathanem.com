import type {
  AccountParty,
  AccountTone,
  AccountType,
  TransactionType,
} from '@/types/account.types'

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  musteri: 'Müşteri',
  tedarikci: 'Tedarikçi',
}

export const ACCOUNT_TONE_LABELS: Record<AccountTone, string> = {
  alacakli: 'Alacaklı',
  borclu: 'Borçlu',
  dengede: 'Dengede',
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  tahsilat: 'Tahsilat',
  odeme: 'Ödeme',
  fatura: 'Fatura',
}

export function accountTone(
  party: Pick<AccountParty, 'balance'>,
): AccountTone {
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

export function formatMoneyTr(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDateTimeTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** Pozitif bakiye = alacak. fatura +, tahsilat −, ödeme + (borç kapatma). */
export function applyTransactionDelta(
  balance: number,
  type: TransactionType,
  amount: number,
): number {
  if (type === 'tahsilat') return balance - amount
  return balance + amount
}
