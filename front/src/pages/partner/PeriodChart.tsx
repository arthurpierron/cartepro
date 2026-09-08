import { Amount } from '../../components/amount'
import { formatEuros, formatNumber } from '../../lib/format'
import type { Bracket } from './types'

function scale(max: number, gradations = 4) {
  const approximate = max / gradations
  const magnitude = 10 ** Math.floor(Math.log10(approximate))
  const normalized = approximate / magnitude
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) * magnitude
  return { step, max: Math.ceil(max / step) * step }
}

export function PeriodChart({ brackets, granularity }: { brackets: Bracket[]; granularity: string }) {
  const maxAmount = Math.max(...brackets.map((b) => b.amount))
  const { step, max } = scale(maxAmount)
  const gradations = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).reverse()

  return (
    <div className="flex flex-col gap-4 border border-line bg-white p-[1.375rem]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="font-sans text-xl font-bold text-blue-deep">Montant reçu par {granularity}</span>
        <span className="font-sans border border-warning px-1.5 py-0.5 text-[0.8125rem] font-bold tracking-[0.05em] text-warning uppercase">
          Simulation
        </span>
      </div>

      <div
        className="flex gap-3"
        role="img"
        aria-label={`Montant reçu par ${granularity}. Maximum : ${formatEuros(maxAmount)}. Valeurs détaillées dans le tableau voisin.`}
      >
        <div className="font-sans flex h-[13.75rem] w-[3.25rem] shrink-0 flex-col justify-between text-right text-[0.6875rem] text-slate tabular-nums">
          {gradations.map((value) => (
            <span key={value} className="leading-none">
              {formatNumber(value)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 flex h-[13.75rem] flex-col justify-between">
            {gradations.map((value) => (
              <div key={value} className="h-px w-full bg-line" />
            ))}
          </div>

          <div className="relative flex h-[13.75rem] items-end gap-2">
            {brackets.map((bracket) => {
              const isHighest = bracket.amount === maxAmount
              const height = (bracket.amount / max) * 100
              return (
                <div key={bracket.label} className="group relative flex h-full flex-1 flex-col justify-end items-center">
                  {isHighest && (
                    <span
                      className="font-sans absolute left-1/2 -translate-x-1/2 text-[0.8125rem] font-bold whitespace-nowrap text-copper tabular-nums"
                      style={{ bottom: `calc(${height}% + 0.25rem)` }}
                    >
                      {formatEuros(bracket.amount)}
                    </span>
                  )}
                  <div
                    className={[
                      'w-full max-w-[1.5rem] rounded-t-[0.25rem]',
                      isHighest ? 'bg-copper' : 'bg-blue-primary',
                    ].join(' ')}
                    style={{ height: `${height}%` }}
                  />

                  <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 flex-col gap-1 border border-line bg-white p-3 whitespace-nowrap shadow-sm group-hover:flex">
                    <span className="font-sans text-[0.8125rem] font-medium text-ink">{bracket.period}</span>
                    <Amount>
                      <span className="font-sans text-[0.9375rem] font-bold text-blue-deep tabular-nums">
                        {formatEuros(bracket.amount)}
                      </span>
                    </Amount>
                    <span className="font-sans text-[0.8125rem] text-slate">
                      {formatNumber(bracket.count)} transactions
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex gap-2 border-t border-line pt-2">
            {brackets.map((bracket) => (
              <span
                key={bracket.label}
                className="font-sans flex-1 text-center text-[0.8125rem] text-slate"
              >
                {bracket.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <span className="font-serif text-sm leading-[1.5] text-slate">
        Montant en €. La {granularity} la plus élevée est en cuivre et porte sa valeur. Les autres valeurs sont
        disponibles au survol et dans le tableau ci-contre.
      </span>
    </div>
  )
}
