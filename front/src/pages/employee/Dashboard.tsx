import { useEffect, useState } from 'react'
import { Amount } from '../../components/amount'
import { BalanceCard } from '../../components/balancecard'
import { Button } from '../../components/button'
import { InfoBanner } from '../../components/infobanner'
import { StateLabel } from '../../components/stateLabel'
import { formatSignedAmount } from '../../lib/format'
import { fetchEmployeeBalance, fetchEmployeeName, fetchEmployeeTransactions } from '../../api/employee'
import { ApiError } from '../../api/client'
import { useAuth } from '../../contexts/AuthContext'
import { EMPLOYEE_TRANSACTION_STATUS_COLOR } from './types'
import type { EmployeeTransaction } from './types'

export interface DashboardProps {
  onPay: () => void
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; balanceCents: number; accountHolderName: string; transactions: EmployeeTransaction[]; offline?: boolean }
  | { status: 'error'; message: string }

export function Dashboard({ onPay }: DashboardProps) {
  const { updateCachedBalance, getCachedBalance } = useAuth()
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })

  useEffect(() => {
    Promise.all([fetchEmployeeBalance(), fetchEmployeeName(), fetchEmployeeTransactions(1)])
      .then(([balanceCents, accountHolderName, { transactions }]) => {
        updateCachedBalance(balanceCents)
        setLoadingState({ status: 'ready', balanceCents, accountHolderName, transactions })
      })
      .catch((err: unknown) => {
        // Hors connexion (ou requête en échec pour toute autre raison) : on
        // retombe sur le dernier solde connu plutôt que sur une erreur brute,
        // s'il y en a un en cache (cf. updateCachedBalance ci-dessus, appelé
        // à chaque consultation réussie). Ni le nom ni l'historique récent ne
        // sont mis en cache, seul le solde l'est.
        const cachedBalance = getCachedBalance()
        if (cachedBalance !== undefined) {
          setLoadingState({
            status: 'ready',
            balanceCents: cachedBalance,
            accountHolderName: '',
            transactions: [],
            offline: true,
          })
          return
        }
        const message = err instanceof ApiError ? err.message : "Votre solde n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [updateCachedBalance, getCachedBalance])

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

  const { balanceCents, accountHolderName, transactions, offline } = loadingState
  const recentTransactions = transactions.slice(0, 4)

  return (
    <div className="flex flex-col justify-center items-center lg:flex-row lg:items-start gap-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
        {offline && (
          <InfoBanner>Vous êtes hors connexion : solde affiché tel que consulté pour la dernière fois en ligne.</InfoBanner>
        )}
        <BalanceCard balance={balanceCents / 100} accountHolderName={accountHolderName} />
        <Button variant="primary" onClick={onPay} fullWidth disabled={offline}>
          Payer
        </Button>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-3 border border-line bg-white p-6">
        <span className="text-lg font-bold text-blue-deep">
          Dernières transactions
          </span>
        {recentTransactions.length === 0 && (
          <span className="font-serif text-slate">
            {offline ? "Historique non disponible hors connexion." : 'Aucune transaction pour le moment.'}
          </span>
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
