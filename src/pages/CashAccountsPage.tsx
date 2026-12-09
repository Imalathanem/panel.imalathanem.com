import { useAuth } from '@/hooks/useAuth'
import { canManageAccounts } from '@/lib/permissions'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Landmark, Plus, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { CashAccountDialog } from '@/components/accounting/CashAccountDialog'
import { TransferDialog } from '@/components/accounting/TransferDialog'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CASH_ACCOUNT_KIND_LABELS } from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { cn } from '@/lib/utils'
import { cashAccountsService } from '@/services/cash-accounts.service'
import type { Currency } from '@/types/account.types'
import type { CashAccount, CashAccountKind } from '@/types/cash.types'

const CASH_KIND_ICONS: Record<CashAccountKind, typeof Wallet> = {
  kasa: Wallet,
  banka: Landmark,
  pos: CreditCard,
}

export function CashAccountsPage() {
  const { profile } = useAuth()
  const canManage = canManageAccounts(profile?.user)
  const [showArchived, setShowArchived] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)

  const query = useQuery({
    queryKey: ['cash-accounts', 'list', showArchived],
    queryFn: () => cashAccountsService.list(showArchived),
  })

  return (
    <div className="space-y-6">
      <AccountingTabs />
      <PageHeader
        title="Kasa & Banka"
        description="Paranın nerede durduğu: kasa, banka ve POS hesapları."
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setTransferOpen(true)}>
                Virman
              </Button>
              <Button onClick={() => setNewOpen(true)}>
                <Plus className="mr-1.5 size-4" aria-hidden="true" />
                Yeni hesap
              </Button>
            </>
          ) : null
        }
      />

      <QueryState
        query={query}
        skeleton={
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        }
      >
        {(accounts) => (
          <>
            <Totals accounts={accounts.filter((item) => !item.archived)} />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {accounts.map((account) => (
                <AccountCard key={account.id} account={account} />
              ))}
            </ul>
          </>
        )}
      </QueryState>

      <label className="inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={showArchived}
          onChange={(event) => setShowArchived(event.target.checked)}
        />
        Arşivlenmiş hesapları göster
      </label>

      <CashAccountDialog open={newOpen} onOpenChange={setNewOpen} />
      <TransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        accounts={query.data ?? []}
      />
    </div>
  )
}

function Totals({ accounts }: { accounts: CashAccount[] }) {
  const totals = new Map<Currency, number>()
  for (const account of accounts) {
    totals.set(
      account.currency,
      (totals.get(account.currency) ?? 0) + account.balance,
    )
  }
  if (totals.size === 0) return null
  return (
    <p className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {[...totals].map(([currency, total]) => (
        <span key={currency}>
          Toplam{' '}
          <span className="mono text-lg font-semibold">
            {formatKurus(total, currency)}
          </span>
        </span>
      ))}
    </p>
  )
}

function AccountCard({ account }: { account: CashAccount }) {
  const Icon = CASH_KIND_ICONS[account.kind]
  return (
    <li>
      <Link
        to={`/cari/kasa/${account.id}`}
        className={cn(
          'block rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50',
          account.archived && 'opacity-60',
        )}
      >
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium">{account.name}</span>
          <span className="text-xs text-muted-foreground">
            {CASH_ACCOUNT_KIND_LABELS[account.kind]}
            {account.archived ? ' · arşivde' : ''}
          </span>
        </div>
        <p
          className={cn(
            'mono mt-3 text-2xl font-semibold',
            account.balance < 0 && 'text-destructive',
          )}
        >
          {formatKurus(account.balance, account.currency)}
        </p>
        {account.iban ? (
          <p className="mono mt-1 text-xs text-muted-foreground">
            IBAN …{account.iban.replace(/\s/g, '').slice(-4)}
          </p>
        ) : null}
      </Link>
    </li>
  )
}
