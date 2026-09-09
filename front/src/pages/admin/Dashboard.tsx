import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { DataTable } from '../../components/datatable'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { Chip } from '../../components/chip'
import { downloadCsv } from '../../lib/csv'
import { formatEuros, formatNumber } from '../../lib/format'
import { granularityLabel, periodRangeLabel, PERIODS, toBrackets } from '../../lib/statsBreakdown'
import { fetchAdminStats } from '../../api/admin'
import { ApiError } from '../../api/client'
import { PeriodChart } from '../partner/PeriodChart'
import { RegionChart } from './RegionChart'
import { bracketColumns } from '../partner/columns'
import type { AdminStats } from '../../api/admin'
import type { Period } from '../partner/types'

type StatsState =
  | { status: 'loading' }
  | { status: 'ready'; stats: AdminStats }
  | { status: 'error'; message: string }

export function DashboardView() {
  const [period, setPeriod] = useState<Period>('mois')
  const [statsState, setStatsState] = useState<StatsState>({ status: 'loading' })

  useEffect(() => {
    setStatsState({ status: 'loading' })
    fetchAdminStats(period)
      .then((stats) => setStatsState({ status: 'ready', stats }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les statistiques n'ont pas pu être chargées."
        setStatsState({ status: 'error', message })
      })
  }, [period])

  if (statsState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {statsState.message}
      </div>
    )
  }

  // Le fetch d'une nouvelle période passe par un effet (donc après le rendu qui suit le clic) :
  // sans ce garde, une frame de transition afficherait les anciennes données avec la nouvelle
  // granularité, produisant des libellés de bracket en double (ex. plusieurs semaines de "mois"
  // réinterprétées comme "mois" de "trimestre" → plusieurs fois "Sept.").
  if (statsState.status !== 'ready' || statsState.stats.periode !== period) {
    return <div className="font-serif p-8 text-center text-base text-slate">Chargement des statistiques…</div>
  }

  const { stats } = statsState
  const granularity = granularityLabel(period)
  const brackets = toBrackets(stats.breakdown, period)
  const maxAmount = brackets.length > 0 ? Math.max(...brackets.map((b) => b.amount)) : 0

  function exportCsv() {
    downloadCsv(
      `tableau-de-bord-national-${period}.csv`,
      ['Période', 'Transactions', 'Montant (€)'],
      brackets.map((b) => [b.period, b.count, b.amount.toFixed(2).replace('.', ',')]),
    )
  }

  return (
    <>
      <ViewHeader
        title="Tableau de bord financier national"
        subtitle={periodRangeLabel(stats.from, stats.to)}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              {PERIODS.map(({ key, label }) => (
                <Chip key={key} active={key === period} onClick={() => setPeriod(key)}>
                  {label}
                </Chip>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              Exporter en CSV
            </Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 md:grid-cols-4">
        <KpiCard label="Crédits donnés" value={formatEuros(stats.creditsGivenCents / 100)} caption="Sur la période" monetary />
        <KpiCard
          label="Crédits consommés"
          value={formatEuros(stats.creditsConsumedCents / 100)}
          caption="Sur la période"
          monetary
        />
        <KpiCard
          label="Partenaires agréés"
          value={formatNumber(stats.partnersTotal)}
          caption="Toutes périodes confondues"
        />
        <KpiCard
          label="Salariés créés"
          value={formatNumber(stats.employeesTotal)}
          caption="Toutes périodes confondues"
        />
      </div>
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-2">
        <PeriodChart brackets={brackets} granularity={granularity} />
        <div className="flex flex-col gap-4">
          <span className="font-sans text-xl font-bold text-blue-deep">Détail par {granularity}</span>
          <DataTable columns={bracketColumns(maxAmount)} data={brackets} rowKey={(b) => b.label} />
        </div>
      </div>
      <RegionChart buckets={stats.regionBreakdown} />
    </>
  )
}
