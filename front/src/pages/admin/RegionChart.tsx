import { Amount } from '../../components/amount'
import { formatEuros, formatNumber } from '../../lib/format'
import type { RegionBreakdownBucket } from '../../api/admin'

/**
 * Barres horizontales : plus lisible que des barres verticales pour 18
 * libellés de région, dont certains longs (ex. "Provence-Alpes-Côte d'Azur").
 * Toutes les régions sont affichées, y compris à 0 (cf. commentaire de
 * getRegionBreakdown côté back), triées par montant décroissant.
 *
 * Une seule couleur (la longueur de barre porte déjà le montant) : un dégradé
 * par valeur double-encoderait la même information. Seule la région en tête
 * est mise en avant en cuivre, même logique que la semaine la plus haute sur
 * le graphique du dessus (PeriodChart) — la barre qui porte l'histoire.
 */
export function RegionChart({ buckets }: { buckets: RegionBreakdownBucket[] }) {
  const sorted = [...buckets].sort((a, b) => b.totalCents - a.totalCents)
  const maxCents = Math.max(...buckets.map((b) => b.totalCents), 1)
  const topCents = sorted[0]?.totalCents ?? 0

  return (
    <div className="flex flex-col gap-5 border border-line bg-white p-[1.375rem]">
      <span className="font-sans text-xl font-bold text-blue-deep">Encaissements par région</span>

      <div
        className="flex flex-col gap-2.5"
        role="img"
        aria-label="Encaissements par région, triés par montant décroissant. Valeurs détaillées au survol."
      >
        {sorted.map((bucket) => {
          const isTop = topCents > 0 && bucket.totalCents === topCents
          const width = (bucket.totalCents / maxCents) * 100
          return (
            <div key={bucket.region} className="group relative flex items-center gap-3">
              <span
                className={[
                  'font-sans w-[13.5rem] shrink-0 truncate text-[0.8125rem]',
                  isTop ? 'font-medium text-ink' : 'text-slate',
                ].join(' ')}
                title={bucket.region}
              >
                {bucket.region}
              </span>

              <div className="h-6 min-w-0 flex-1 rounded-full bg-line">
                {width > 0 && (
                  <div
                    className={['h-full rounded-full transition-[width] duration-300', isTop ? 'bg-copper' : 'bg-blue-primary'].join(
                      ' ',
                    )}
                    style={{ width: `${width}%` }}
                  />
                )}
              </div>

              <span
                className={[
                  'font-sans w-[6rem] shrink-0 text-right text-[0.8125rem] tabular-nums',
                  isTop ? 'font-bold text-copper' : 'font-medium text-blue-deep',
                ].join(' ')}
              >
                {formatEuros(bucket.totalCents / 100)}
              </span>

              <div className="pointer-events-none absolute top-full left-[13.5rem] z-20 mt-2 hidden flex-col gap-1 border border-line bg-white p-3 whitespace-nowrap shadow-sm group-hover:flex">
                <span className="font-sans text-[0.8125rem] font-medium text-ink">{bucket.region}</span>
                <Amount>
                  <span className="font-sans text-[0.9375rem] font-bold text-blue-deep tabular-nums">
                    {formatEuros(bucket.totalCents / 100)}
                  </span>
                </Amount>
                <span className="font-sans text-[0.8125rem] text-slate">{formatNumber(bucket.count)} transactions</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
