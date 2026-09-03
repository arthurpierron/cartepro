import { useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Chip } from '../../components/chip'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { dossierCompletColumns } from './columns'
import { DOSSIERS_COMPLETS } from './mockData'
import type { StatutDossier } from './types'

const STATUT_FILTRES: { key: StatutDossier; label: string }[] = [
  { key: 'a_instruire', label: 'À instruire' },
  { key: 'agreee', label: 'Agréées' },
  { key: 'refusee', label: 'Refusées' },
]

export function DemandesView() {
  const [dossiers, setDossiers] = useState(DOSSIERS_COMPLETS)
  const [filtre, setFiltre] = useState<StatutDossier>('a_instruire')
  const refus = useConfirmAction<string>()

  const dossierEnRefus = dossiers.find((d) => d.siret === refus.pendingId) ?? null
  const dossiersFiltres = dossiers.filter((d) => d.statut === filtre)

  function agreer(siret: string) {
    setDossiers((prev) => prev.map((d) => (d.siret === siret ? { ...d, statut: 'agreee' } : d)))
  }

  function confirmerRefus() {
    refus.confirm((siret, motif) => {
      setDossiers((prev) => prev.map((d) => (d.siret === siret ? { ...d, statut: 'refusee', motifRefus: motif } : d)))
    })
  }

  return (
    <>
      <ViewHeader
        title="Demandes d'agrément"
        subtitle={`${dossiers.filter((d) => d.statut === 'a_instruire').length} dossier(s) en attente d'instruction.`}
        action={
          <div className="flex gap-2">
            {STATUT_FILTRES.map(({ key, label }) => (
              <Chip key={key} active={key === filtre} onClick={() => setFiltre(key)}>
                {label} · {dossiers.filter((d) => d.statut === key).length}
              </Chip>
            ))}
          </div>
        }
      />
      {dossiersFiltres.length > 0 ? (
        <DataTable
          columns={dossierCompletColumns({ onAgreer: agreer, onDemanderRefus: refus.request })}
          data={dossiersFiltres}
          rowKey={(d) => d.siret}
        />
      ) : (
        <div className="border border-line bg-white p-8 text-center font-spectral text-base text-slate">
          Aucun dossier dans cette catégorie.
        </div>
      )}
      <InfoBanner>
        Un refus ouvre un écran de confirmation où le motif est obligatoire : il est notifié au demandeur et conservé au
        dossier.
      </InfoBanner>

      <ConfirmDialog
        open={refus.isOpen}
        title={dossierEnRefus ? `Refuser le dossier de ${dossierEnRefus.nom}` : ''}
        description="Cette action est notifiée au demandeur et conservée dans le journal des actions. Elle est irréversible."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!refus.reason.trim()}
        onConfirm={confirmerRefus}
        onCancel={refus.cancel}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : pièces manquantes, secteur non éligible…"
          value={refus.reason}
          onChange={(e) => refus.setReason(e.target.value)}
        />
      </ConfirmDialog>
    </>
  )
}
