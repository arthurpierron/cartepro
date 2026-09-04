import { useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Chip } from '../../components/chip'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { affiliationColumns } from './columns'
import { DEMANDES_AFFILIATION } from './mockData'
import type { StatutAffiliation } from './types'

const STATUT_FILTRES: { key: StatutAffiliation; label: string }[] = [
  { key: 'en_attente', label: 'En attente' },
  { key: 'acceptee', label: 'Acceptées' },
  { key: 'refusee', label: 'Refusées' },
]

export function SalariesView() {
  const [demandes, setDemandes] = useState(DEMANDES_AFFILIATION)
  const [filtre, setFiltre] = useState<StatutAffiliation>('en_attente')
  const refus = useConfirmAction<string>()

  const demandeEnRefus = demandes.find((d) => d.id === refus.pendingId) ?? null
  const demandesFiltrees = demandes.filter((d) => d.statut === filtre)

  function accepter(id: string) {
    setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'acceptee' } : d)))
  }

  function confirmerRefus() {
    refus.confirm((id, motif) => {
      setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'refusee', motifRefus: motif } : d)))
    })
  }

  return (
    <>
      <ViewHeader
        title="Salariés"
        subtitle={`${demandes.filter((d) => d.statut === 'en_attente').length} demande(s) en attente de décision.`}
        action={
          <div className="flex gap-2">
            {STATUT_FILTRES.map(({ key, label }) => (
              <Chip key={key} active={key === filtre} onClick={() => setFiltre(key)}>
                {label} · {demandes.filter((d) => d.statut === key).length}
              </Chip>
            ))}
          </div>
        }
      />
      {demandesFiltrees.length > 0 ? (
        <DataTable
          columns={affiliationColumns({ onAccepter: accepter, onDemanderRefus: refus.request })}
          data={demandesFiltrees}
          rowKey={(d) => d.id}
        />
      ) : (
        <div className="border border-line bg-white p-8 text-center font-spectral text-base text-slate">
          Aucune demande dans cette catégorie.
        </div>
      )}
      <InfoBanner>
        Un salarié qui saisit le SIREN de votre établissement apparaît ici. Accepter le rattache à votre effectif pour
        les prochains abondements ; refuser ouvre un écran de confirmation où le motif est obligatoire.
      </InfoBanner>

      <ConfirmDialog
        open={refus.isOpen}
        title={demandeEnRefus ? `Refuser le rattachement de ${demandeEnRefus.nom}` : ''}
        description="Le salarié n'est pas rattaché à votre effectif. Il peut retenter une demande."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!refus.reason.trim()}
        onConfirm={confirmerRefus}
        onCancel={refus.cancel}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : ne fait pas partie des effectifs déclarés…"
          value={refus.reason}
          onChange={(e) => refus.setReason(e.target.value)}
        />
      </ConfirmDialog>
    </>
  )
}
