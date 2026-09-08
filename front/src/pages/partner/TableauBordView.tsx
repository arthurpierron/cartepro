import { useState } from 'react'
import { Button } from '../../components/button'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { downloadCsv } from '../../lib/csv'
import { formatEuros, formatNumber } from '../../lib/format'
import { PeriodChart } from './PeriodChart'
import { bracketColumns } from './columns'
import { PERIODS, STATS_BY_PERIOD } from './mockData'
import type { Period } from './types'

export function TableauBordView() {
  const [period, setPeriod] = useState<Period>('month')

  const stats = STATS_BY_PERIOD[period]
  const maxAmount = Math.max(...stats.brackets.map((b) => b.amount))

  function exportCsv() {
    downloadCsv(
      `tableau-de-bord-${period}.csv`,
      ['Période', 'Transactions', 'Montant (€)'],
      stats.brackets.map((b) => [b.period, b.count, b.amount.toFixed(2).replace('.', ',')]),
    )
  }

  return (
    <>
      <ViewHeader
        title="Tableau de bord financier"
        subtitle={stats.title}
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
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Montant reçu" value={formatEuros(stats.amountReceived)} caption={stats.evolution} monetary />
        <KpiCard label="Transactions" value={formatNumber(stats.transactions)} caption={stats.pace} />
        <KpiCard label="Panier moyen" value={formatEuros(stats.averageBasket)} caption="Par transaction" monetary />
        <KpiCard
          label="Versé sur compte"
          value={formatEuros(stats.paidOut)}
          caption={`Reste ${formatEuros(stats.remaining)} à verser`}
          monetary
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-2">
        <PeriodChart brackets={stats.brackets} granularity={stats.granularity} />
        <div className="flex flex-col gap-4">
          <span className="font-sans text-xl font-bold text-blue-deep">Détail par {stats.granularity}</span>
          <DataTable columns={bracketColumns(maxAmount)} data={stats.brackets} rowKey={(b) => b.label} />
        </div>
      </div>
    </>
  )
}
