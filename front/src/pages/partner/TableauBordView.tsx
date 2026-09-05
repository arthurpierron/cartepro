import { useState } from 'react'
import { Button } from '../../components/button'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { downloadCsv } from '../../lib/csv'
import { formatEuros, formatNombre } from '../../lib/format'
import { PeriodChart } from './PeriodChart'
import { trancheColumns } from './columns'
import { PERIODES, STATS_PAR_PERIODE } from './mockData'
import type { Periode } from './types'

export function TableauBordView() {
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
        title="Tableau de bord financier"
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
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Montant reçu" value={formatEuros(stats.montantRecu)} caption={stats.evolution} monetary />
        <KpiCard label="Transactions" value={formatNombre(stats.transactions)} caption={stats.rythme} />
        <KpiCard label="Panier moyen" value={formatEuros(stats.panierMoyen)} caption="Par transaction" monetary />
        <KpiCard
          label="Versé sur compte"
          value={formatEuros(stats.verse)}
          caption={`Reste ${formatEuros(stats.reste)} à verser`}
          monetary
        />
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
