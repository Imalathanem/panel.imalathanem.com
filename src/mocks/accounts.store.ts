import type {
  AccountListParams,
  AccountParty,
  AccountStats,
  AddTransactionInput,
  CreateAccountInput,
} from '@/types/account.types'
import {
  accountTone,
  applyTransactionDelta,
  formatMoneyTr,
  TRANSACTION_TYPE_LABELS,
} from '@/lib/accounts'
import { SEED_ACCOUNTS } from './accounts.seed'

let parties: AccountParty[] = structuredClone(SEED_ACCOUNTS)

function parseCodeSuffix(code: string): number {
  const match = /CR-(\d+)$/.exec(code)
  return match ? Number(match[1]) : 0
}

function nextCode(): string {
  const max = parties.reduce(
    (acc, item) => Math.max(acc, parseCodeSuffix(item.code)),
    0,
  )
  return `CR-${String(max + 1).padStart(4, '0')}`
}

export const accountsStore = {
  list(params: AccountListParams = {}): AccountParty[] {
    const search = params.search?.trim().toLocaleLowerCase('tr-TR') ?? ''
    const tone = params.tone ?? 'hepsi'
    const type = params.type ?? 'hepsi'

    let result = parties.filter((item) => {
      if (type !== 'hepsi' && item.type !== type) return false
      if (tone !== 'hepsi' && accountTone(item) !== tone) return false
      if (!search) return true
      const haystack =
        `${item.code} ${item.name} ${item.city} ${item.phone}`.toLocaleLowerCase(
          'tr-TR',
        )
      return haystack.includes(search)
    })

    const sort = params.sort ?? 'yeni'
    if (sort === 'ad') {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name, 'tr-TR'),
      )
    } else if (sort === 'bakiye') {
      result = [...result].sort((a, b) => b.balance - a.balance)
    } else {
      result = [...result].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
    }

    if (params.limit !== undefined) result = result.slice(0, params.limit)
    return structuredClone(result)
  },

  getById(id: string): AccountParty | null {
    const found = parties.find((item) => item.id === id)
    return found ? structuredClone(found) : null
  },

  getStats(): AccountStats {
    const receivable = parties
      .filter((p) => p.balance > 0)
      .reduce((sum, p) => sum + p.balance, 0)
    const payable = parties
      .filter((p) => p.balance < 0)
      .reduce((sum, p) => sum + Math.abs(p.balance), 0)
    return { total: parties.length, receivable, payable }
  },

  create(payload: CreateAccountInput): AccountParty {
    const now = new Date().toISOString()
    const created: AccountParty = {
      id: `ac-${crypto.randomUUID().slice(0, 8)}`,
      code: nextCode(),
      name: payload.name,
      type: payload.type,
      phone: payload.phone,
      city: payload.city,
      balance: 0,
      createdAt: now,
      updatedAt: now,
      note: payload.note ?? null,
      transactions: [],
    }
    parties = [created, ...parties]
    return structuredClone(created)
  },

  addTransaction(id: string, payload: AddTransactionInput): AccountParty {
    const index = parties.findIndex((item) => item.id === id)
    if (index < 0) throw new Error('Cari hesap bulunamadı')

    const current = parties[index]!
    const now = new Date().toISOString()
    const nextBalance = applyTransactionDelta(
      current.balance,
      payload.type,
      payload.amount,
    )

    const updated: AccountParty = {
      ...current,
      balance: nextBalance,
      updatedAt: now,
      transactions: [
        {
          id: `at-${crypto.randomUUID().slice(0, 8)}`,
          at: now,
          actorName: 'Siz',
          type: payload.type,
          amount: payload.amount,
          message: `${TRANSACTION_TYPE_LABELS[payload.type]}: ${formatMoneyTr(payload.amount)}${
            payload.note ? ` — ${payload.note}` : ''
          }`,
        },
        ...current.transactions,
      ],
    }

    parties = [...parties.slice(0, index), updated, ...parties.slice(index + 1)]
    return structuredClone(updated)
  },
}
