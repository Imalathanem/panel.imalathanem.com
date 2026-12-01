import type { Currency } from '@/types/account.types'

export type CashAccountKind = 'kasa' | 'banka' | 'pos'
export type CashMovementType =
  'acilis' | 'tahsilat' | 'odeme' | 'virman_giris' | 'virman_cikis' | 'duzeltme'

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
