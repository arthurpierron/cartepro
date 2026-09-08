import { Button } from '../../components/button'
import { DataTable } from '../../components/datatable'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { PERIODS, STATS_BY_PERIOD } from '../partner/mockData'
import { Chip } from '../../components/chip'
import { useState } from 'react'
import type { Period } from '../partner/types'
import { downloadCsv } from '../../lib/csv'
import { PeriodChart } from '../partner/PeriodChart'
import { bracketColumns } from '../partner/columns'

export function DashboardView() {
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
        title="Tableau de bord financier national"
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
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 md:grid-cols-4">
        <KpiCard label="Crédits donnés" value="184,2 M€" caption="Cumul 2026" monetary />
        <KpiCard label="Crédits consommés" value="184,2 M€" caption="Crédits consommés" monetary />
        <KpiCard label="Partenaires agréés" value="12 841" caption="+ 312 ce mois" />
        <KpiCard label="Salariés créés" value="406 730" caption="+ 1 234 ce mois" />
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
