import { useEffect, useState } from 'react'
import { Amount } from '../../components/amount'
import { BalanceCard } from '../../components/balancecard'
import { Button } from '../../components/button'
import { StateLabel } from '../../components/stateLabel'
import { formatSignedAmount } from '../../lib/format'
import { fetchEmployeeBalance, fetchEmployeeName, fetchEmployeeTransactions } from '../../api/employee'
import { ApiError } from '../../api/client'
import { EMPLOYEE_TRANSACTION_STATUS_COLOR } from './types'
import type { EmployeeTransaction } from './types'

export interface DashboardProps {
  onPay: () => void
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; balanceCents: number; accountHolderName: string; transactions: EmployeeTransaction[] }
  | { status: 'error'; message: string }

export function Dashboard({ onPay }: DashboardProps) {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })

  useEffect(() => {
    Promise.all([fetchEmployeeBalance(), fetchEmployeeName(), fetchEmployeeTransactions(1)])
      .then(([balanceCents, accountHolderName, { transactions }]) =>
        setLoadingState({ status: 'ready', balanceCents, accountHolderName, transactions }),
      )
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Votre solde n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  if (loadingState.status === 'loading') {
    return <div className="font-serif p-8 text-center text-base text-slate">Chargement de votre solde…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  const { balanceCents, accountHolderName, transactions } = loadingState
  const recentTransactions = transactions.slice(0, 4)

  return (
    <div className="flex flex-col justify-center items-center lg:flex-row lg:items-start gap-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
        <BalanceCard balance={balanceCents / 100} accountHolderName={accountHolderName} />
        <Button variant="primary" onClick={onPay} fullWidth>
          Payer
        </Button>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-3 border border-line bg-white p-6">
        <span className="text-lg font-bold text-blue-deep">
          Dernières transactions
          </span>
        {recentTransactions.length === 0 && (
          <span className="font-serif text-slate">Aucune transaction pour le moment.</span>
        )}
        {recentTransactions.map((t) => (
          <div key={t.reference} className="flex items-center justify-between gap-4 border-t border-line pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-ink">{t.partner}</span>
              <StateLabel color={EMPLOYEE_TRANSACTION_STATUS_COLOR[t.status]} className="text-sm">
                {t.status}
              </StateLabel>
            </div>
            <Amount className="justify-end">
              <span className="font-medium text-blue-deep tabular-nums">
                {formatSignedAmount(t.amount, t.type)}
              </span>
            </Amount>
          </div>
        ))}
      </div>
    </div>
  )
};
