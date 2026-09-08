import logoMark from '../assets/favicon.svg'
import { formatEuros, formatMontantSigne } from '../lib/format'

export interface BalanceCardProps {
  balance: number
  lastMovementAmount?: number
  /** credit = abondement/retour d'argent (+), debit = paiement chez un partenaire (−). */
  lastMovementType?: 'credit' | 'debit'
}

/** Carte de solde de l'espace salarié, dans l'esprit d'une vraie carte bancaire. */
export function BalanceCard({ balance, lastMovementAmount, lastMovementType }: BalanceCardProps) {
  return (
    <div className="flex w-full max-w-lg flex-col gap-7 rounded-2xl bg-blue-primary p-8 text-white">
      <div className="flex items-center justify-between gap-3">
        <span className="font-sans text-base text-white/70">Solde disponible</span>
        <div className="rounded-md bg-white p-1.5">
          <img src={logoMark} alt="Carte Pro" className="h-6 w-auto" />
        </div>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="font-sans text-6xl font-bold tabular-nums">{formatEuros(balance)}</span>
        <span className="font-sans border border-white/40 px-1.5 py-0.5 text-xs font-bold tracking-wider text-white/80 uppercase">
          Simulation
        </span>
      </div>

      {lastMovementAmount !== undefined && (
        <div className="flex items-center justify-between border-t border-white/20 pt-5">
          <span className="font-sans text-base text-white/70">Dernier mouvement</span>
          <span className="font-sans text-base font-medium tabular-nums">
            {formatMontantSigne(lastMovementAmount, lastMovementType ?? 'debit')}
          </span>
        </div>
      )}
    </div>
  )
}
