import { useEffect, useState } from 'react'
import { Amount } from '../../components/amount'
import { BalanceCard } from '../../components/balancecard'
import { Button } from '../../components/button'
import { StateLabel } from '../../components/stateLabel'
import { formatMontantSigne } from '../../lib/format'
import { fetchEmployeeBalance, fetchEmployeeTransactions } from '../../api/employee'
import { ApiError } from '../../api/client'
import { STATUT_TRANSACTION_EMPLOYE_COLOR } from './types'
import type { TransactionEmploye } from './types'

export interface DashboardProps {
  onPay: () => void
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; balanceCents: number; transactions: TransactionEmploye[] }
  | { status: 'error'; message: string }

export function Dashboard({ onPay }: DashboardProps) {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })

  useEffect(() => {
    Promise.all([fetchEmployeeBalance(), fetchEmployeeTransactions()])
      .then(([balanceCents, transactions]) => setLoadingState({ status: 'ready', balanceCents, transactions }))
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

  const { balanceCents, transactions } = loadingState
  const dernieres = transactions.slice(0, 4)

  return (
    <div className="flex flex-col justify-center items-center lg:flex-row lg:items-start gap-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
        <BalanceCard
          balance={balanceCents / 100}
          lastMovementAmount={dernieres[0]?.montant}
          lastMovementType={dernieres[0]?.type}
        />
        <Button variant="primary" onClick={onPay} fullWidth>
          Payer
        </Button>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-3 border border-line bg-white p-6">
        <span className="text-lg font-bold text-blue-deep">
          Dernières transactions
          </span>
        {dernieres.length === 0 && (
          <span className="font-serif text-slate">Aucune transaction pour le moment.</span>
        )}
        {dernieres.map((t) => (
          <div key={t.reference} className="flex items-center justify-between gap-4 border-t border-line pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-ink">{t.partenaire}</span>
              <StateLabel color={STATUT_TRANSACTION_EMPLOYE_COLOR[t.etat]} className="text-sm">
                {t.etat}
              </StateLabel>
            </div>
            <Amount className="justify-end">
              <span className="font-medium text-blue-deep tabular-nums">
                {formatMontantSigne(t.montant, t.type)}
              </span>
            </Amount>
          </div>
        ))}
      </div>
    </div>
  )
};
