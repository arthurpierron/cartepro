import { Button } from '../../components/button'
import { DataTable } from '../../components/datatable'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { PERIODES, STATS_PAR_PERIODE } from '../partner/mockData'
import { Chip } from '../../components/chip'
import { useState } from 'react'
import type { Periode } from '../partner/types'
import { downloadCsv } from '../../lib/csv'
import { PeriodChart } from '../partner/PeriodChart'
import { trancheColumns } from '../partner/columns'

export function DashboardView() {
  const [periode, setPeriode] = useState<Periode>('mois')

  const stats = STATS_PAR_PERIODE[periode]
  const maxMontant = Math.max(...stats.tranches.map((t) => t.montant))


  function exporterCsv() {
    downloadCsv(
      `tableau-de-bord-${periode}.csv`,
      ['Période', 'Transactions', 'Montant (€)'],
      stats.tranches.map((t) => [t.periode, t.nb, t.montant.toFixed(2).replace('.', ',')]),
    )
  }

  return (
    <>
      <ViewHeader
        title="Tableau de bord financier national"
        subtitle={stats.intitule}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              {PERIODES.map(({ key, label }) => (
                <Chip key={key} active={key === periode} onClick={() => setPeriode(key)}>
                  {label}
                </Chip>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={exporterCsv}>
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
        <PeriodChart tranches={stats.tranches} granularite={stats.granularite} />
        <div className="flex flex-col gap-4">
          <span className="font-marianne text-xl font-bold text-blue-deep">Détail par {stats.granularite}</span>
          <DataTable columns={trancheColumns(maxMontant)} data={stats.tranches} rowKey={(t) => t.libelle} />
        </div>
      </div>
    </>
  )
}
