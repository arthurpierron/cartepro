import { Amount } from '../../components/amount'
import { Button } from '../../components/button'
import { EtatLabel } from '../../components/etatlabel'
import { formatEuros } from '../../lib/format'
import { STATUT_TRANSACTION_COLOR } from '../../lib/transactionStatus'
import { HISTORIQUE, SOLDE } from './mockData'

export function CarteView({ onPayer }: { onPayer: () => void }) {
  const dernieres = HISTORIQUE.slice(0, 4)

  return (
    <div className="mx-auto flex w-full max-w-[36rem] flex-col gap-7">
      <div className="flex flex-col items-center gap-6 border border-line bg-white p-10 text-center">
        <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
          Solde à dépenser chez vos partenaires préférés !
        </span>
        {/* Échelle Display de la charte (Marianne Bold 56/60) : le montant est l'élément
            le plus grand de l'écran, aucun autre visuel ne le concurrence. */}
        <Amount>
          <span className="font-marianne text-[3.5rem] leading-[1.07] font-bold text-blue-deep tabular-nums">
            {formatEuros(SOLDE)}
          </span>
        </Amount>
        <span className="font-spectral max-w-[36ch] text-base text-slate">
          Utilisable exclusivement auprès des partenaires référencés, dans la limite du solde disponible.
        </span>
        <Button variant="primary" onClick={onPayer}>
          Payer
        </Button>
      </div>

      <div className="flex flex-col gap-3 border border-line bg-white p-6">
        <span className="font-marianne text-lg font-bold text-blue-deep">Dernières transactions</span>
        {dernieres.map((t) => (
          <div key={t.reference} className="flex items-center justify-between gap-4 border-t border-line pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-marianne text-[0.9375rem] text-ink">{t.partenaire}</span>
              <span className="font-marianne text-[0.8125rem]">
                <EtatLabel color={STATUT_TRANSACTION_COLOR[t.etat]}>{t.etat}</EtatLabel>
              </span>
            </div>
            <Amount className="justify-end">
              <span className="font-marianne text-[0.9375rem] font-medium text-blue-deep tabular-nums">
                {formatEuros(t.montant)}
              </span>
            </Amount>
          </div>
        ))}
      </div>
    </div>
  )
}
