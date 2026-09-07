import { Button } from '../../components/button'
import { DataTable } from '../../components/datatable'
import { Amount } from '../../components/amount'
import { EtatLabel } from '../../components/etatlabel'
import { KpiCard } from '../../components/kpicard'
import { ViewHeader } from '../../components/viewheader'
import { DOSSIER_COLUMNS } from './columns'
import { ABONDEMENTS_EN_COURS, DOSSIERS } from './mockData'
import { STATUT_ABONDEMENT_COLOR } from './types'

export function DashboardView({ onGererAbondements }: { onGererAbondements: () => void }) {
  return (
    <>
      <ViewHeader title="Tableau de bord national" />
      {/* Une seule colonne sous 640 px : à deux, un montant + la mention « Simulation » déborde. */}
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 md:grid-cols-4">
        <KpiCard label="Crédits émis" value="184,2 M€" caption="Cumul 2026" monetary />
        <KpiCard label="Taux d'usage" value="71,4 %" caption="Crédits consommés" />
        <KpiCard label="Partenaires agréés" value="12 841" caption="+ 312 ce mois" />
        <KpiCard label="Salariés dotés" value="406 730" caption="2 914 employeurs" />
      </div>
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-2">
        <div className="border border-line">
          <div className="flex items-baseline justify-between gap-4 border-b border-line px-[1.375rem] py-[1.125rem]">
            <span className="font-marianne text-xl font-bold text-blue-deep">Demandes à instruire</span>
          </div>
          <DataTable columns={DOSSIER_COLUMNS} data={DOSSIERS} rowKey={(d) => d.siret} />
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-[0.875rem] border border-line p-[1.375rem]">
            <span className="font-marianne text-lg font-bold text-blue-deep">Abondements en cours</span>
            {ABONDEMENTS_EN_COURS.map((a) => (
              <div key={a.employeur} className="flex justify-between gap-3 border-t border-line pt-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-marianne text-[0.9375rem] font-medium text-ink">{a.employeur}</span>
                  <span className="font-marianne text-[0.8125rem]">
                    <EtatLabel color={STATUT_ABONDEMENT_COLOR[a.etat]}>{a.etat}</EtatLabel>
                  </span>
                </div>
                <Amount className="justify-end">
                  <span className="font-marianne text-[0.9375rem] font-medium whitespace-nowrap text-blue-deep tabular-nums">
                    {a.montant}
                  </span>
                </Amount>
              </div>
            ))}
            <Button variant="secondary" onClick={onGererAbondements}>
              Gérer les abondements
            </Button>
          </div>
          <div className="flex flex-col gap-3 border border-line p-[1.375rem]">
            <span className="font-marianne text-lg font-bold text-blue-deep">Usage par région</span>
            <div
              className="flex h-[8.125rem] items-center justify-center"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(135deg, var(--color-disabled-bg) 0 0.5rem, var(--color-paper) 0.5rem 1rem)',
              }}
            >
              <span className="border border-line bg-white px-[0.625rem] py-[0.375rem] font-mono text-xs text-slate">
                carte choroplèthe
              </span>
            </div>
            <span className="font-spectral text-sm leading-[1.5] text-slate">
              Échelle en 5 paliers de bleu institutionnel, valeur chiffrée accessible au survol et en tableau.
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
