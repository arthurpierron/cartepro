import { Amount } from '../../components/amount'
import { formatEuros, formatNombre } from '../../lib/format'
import type { Tranche } from './types'

function echelle(max: number, graduations = 4) {
  const approximatif = max / graduations
  const magnitude = 10 ** Math.floor(Math.log10(approximatif))
  const normalise = approximatif / magnitude
  const pas = (normalise <= 1 ? 1 : normalise <= 2 ? 2 : normalise <= 2.5 ? 2.5 : normalise <= 5 ? 5 : 10) * magnitude
  return { pas, maximum: Math.ceil(max / pas) * pas }
}

export function PeriodChart({ tranches, granularite }: { tranches: Tranche[]; granularite: string }) {
  const maxMontant = Math.max(...tranches.map((t) => t.montant))
  const { pas, maximum } = echelle(maxMontant)
  const graduations = Array.from({ length: Math.round(maximum / pas) + 1 }, (_, i) => i * pas).reverse()

  return (
    <div className="flex flex-col gap-4 border border-line bg-white p-[1.375rem]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="font-marianne text-xl font-bold text-blue-deep">Montant reçu par {granularite}</span>
        <span className="font-marianne border border-warning px-1.5 py-0.5 text-[0.8125rem] font-bold tracking-[0.05em] text-warning uppercase">
          Simulation
        </span>
      </div>

      <div
        className="flex gap-3"
        role="img"
        aria-label={`Montant reçu par ${granularite}. Maximum : ${formatEuros(maxMontant)}. Valeurs détaillées dans le tableau voisin.`}
      >
        <div className="font-marianne flex h-[13.75rem] w-[3.25rem] shrink-0 flex-col justify-between text-right text-[0.6875rem] text-slate tabular-nums">
          {graduations.map((valeur) => (
            <span key={valeur} className="leading-none">
              {formatNombre(valeur)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 flex h-[13.75rem] flex-col justify-between">
            {graduations.map((valeur) => (
              <div key={valeur} className="h-px w-full bg-line" />
            ))}
          </div>

          <div className="relative flex h-[13.75rem] items-end gap-2">
            {tranches.map((tranche) => {
              const plusHaute = tranche.montant === maxMontant
              const hauteur = (tranche.montant / maximum) * 100
              return (
                <div key={tranche.libelle} className="group relative flex h-full flex-1 flex-col justify-end items-center">
                  {plusHaute && (
                    <span
                      className="font-marianne absolute left-1/2 -translate-x-1/2 text-[0.8125rem] font-bold whitespace-nowrap text-copper tabular-nums"
                      style={{ bottom: `calc(${hauteur}% + 0.25rem)` }}
                    >
                      {formatEuros(tranche.montant)}
                    </span>
                  )}
                  <div
                    className={[
                      'w-full max-w-[1.5rem] rounded-t-[0.25rem]',
                      plusHaute ? 'bg-copper' : 'bg-blue-primary',
                    ].join(' ')}
                    style={{ height: `${hauteur}%` }}
                  />

                  <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 flex-col gap-1 border border-line bg-white p-3 whitespace-nowrap shadow-sm group-hover:flex">
                    <span className="font-marianne text-[0.8125rem] font-medium text-ink">{tranche.periode}</span>
                    <Amount>
                      <span className="font-marianne text-[0.9375rem] font-bold text-blue-deep tabular-nums">
                        {formatEuros(tranche.montant)}
                      </span>
                    </Amount>
                    <span className="font-marianne text-[0.8125rem] text-slate">
                      {formatNombre(tranche.nb)} transactions
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex gap-2 border-t border-line pt-2">
            {tranches.map((tranche) => (
              <span
                key={tranche.libelle}
                className="font-marianne flex-1 text-center text-[0.8125rem] text-slate"
              >
                {tranche.libelle}
              </span>
            ))}
          </div>
        </div>
      </div>

      <span className="font-spectral text-sm leading-[1.5] text-slate">
        Montant en €. La {granularite} la plus élevée est en cuivre et porte sa valeur. Les autres valeurs sont
        disponibles au survol et dans le tableau ci-contre.
      </span>
    </div>
  )
}
