import { Amount } from '../../components/amount'
import { BalanceCard } from '../../components/balancecard'
import { Button } from '../../components/button'
import { StateLabel } from '../../components/stateLabel'
import { formatEuros } from '../../lib/format'
import { STATUT_TRANSACTION_COLOR } from '../../lib/transactionStatus'
import { HISTORIQUE, SOLDE } from './mockData'

export interface DashboardProps {
  onPay: () => void
}

export function Dashboard({ onPay }: DashboardProps) {
  const dernieres = HISTORIQUE.slice(0, 4)

  return (
    <div className="flex flex-col justify-center items-center lg:flex-row lg:items-start gap-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
        <BalanceCard balance={SOLDE} lastMovementAmount={dernieres[0]?.montant} />
        <Button variant="primary" onClick={onPay} fullWidth>
          Payer
        </Button>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-3 border border-line bg-white p-6">
        <span className="text-lg font-bold text-blue-deep">
          Dernières transactions
          </span>
        {dernieres.map((t) => (
          <div key={t.reference} className="flex items-center justify-between gap-4 border-t border-line pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-ink">{t.partenaire}</span>
              <StateLabel color={STATUT_TRANSACTION_COLOR[t.etat]} className="text-sm">
                {t.etat}
              </StateLabel>
            </div>
            <Amount className="justify-end">
              <span className="font-medium text-blue-deep tabular-nums">
                {formatEuros(t.montant)}
              </span>
            </Amount>
          </div>
        ))}
      </div>
    </div>
  )
};

