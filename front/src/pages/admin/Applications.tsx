import { useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Chip } from '../../components/chip'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { dossierCompletColumns, rattachementEmployeurColumns } from './columns'
import { DEMANDES_RATTACHEMENT_EMPLOYEUR, DOSSIERS_COMPLETS } from './mockData'
import type { StatutAffiliation, StatutDossier } from './types'

const STATUT_FILTRES_DOSSIERS: { key: StatutDossier; label: string }[] = [
  { key: 'a_instruire', label: 'À instruire' },
  { key: 'agreee', label: 'Agréées' },
  { key: 'refusee', label: 'Refusées' },
]

const STATUT_FILTRES_AFFILIATION: { key: StatutAffiliation; label: string }[] = [
  { key: 'en_attente', label: 'En attente' },
  { key: 'acceptee', label: 'Acceptées' },
  { key: 'refusee', label: 'Refusées' },
]

export function Applications() {
  const [dossiers, setDossiers] = useState(DOSSIERS_COMPLETS)
  const [demandes, setDemandes] = useState(DEMANDES_RATTACHEMENT_EMPLOYEUR)

  const [filtreAffiliation, setFiltreAffiliation] = useState<StatutAffiliation>('en_attente')
  const [filtreDossier, setFiltreDossier] = useState<StatutDossier>('a_instruire')
  const refus = useConfirmAction<string>()
  const refusRattachement = useConfirmAction<string>()

  const dossierEnRefus = dossiers.find((d) => d.siret === refus.pendingId) ?? null
  const demandeEnRefus = demandes.find((d) => d.id === refusRattachement.pendingId) ?? null
  const dossiersFiltres = dossiers.filter((d) => d.statut === filtreDossier)

  const demandesFiltrees = demandes.filter((d) => d.statut === filtreAffiliation)

  function agreer(siret: string) {
    setDossiers((prev) => prev.map((d) => (d.siret === siret ? { ...d, statut: 'agreee' } : d)))
  }

  function accepterRattachement(id: string) {
    setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'acceptee' } : d)))
  }

  function confirmerRefusRattachement() {
    refusRattachement.confirm((id, motif) => {
      setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'refusee', motifRefus: motif } : d)))
    })
  }

  function confirmerRefus() {
    refus.confirm((siret, motif) => {
      setDossiers((prev) => prev.map((d) => (d.siret === siret ? { ...d, statut: 'refusee', motifRefus: motif } : d)))
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <ViewHeader
          title="Demandes d'agrément"
          subtitle={`${dossiers.filter((d) => d.statut === 'a_instruire').length} partenaire(s) en attente d'instruction.`}
          action={
            <div className="flex gap-2">
              {STATUT_FILTRES_DOSSIERS.map(({ key, label }) => (
                <Chip key={key} active={key === filtreDossier} onClick={() => setFiltreDossier(key)}>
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
      </div>
      <div className="flex flex-col gap-4">
        <ViewHeader
          title="Demandes de rattachement"
          subtitle={`${demandes.filter((d) => d.statut === 'en_attente').length} salarié(s) en attente de décision.`}
          action={
            <div className="flex flex-wrap gap-2">
              {STATUT_FILTRES_AFFILIATION.map(({ key, label }) => (
                <Chip key={key} active={key === filtreAffiliation} onClick={() => setFiltreAffiliation(key)}>
                  {label} · {demandes.filter((d) => d.statut === key).length}
                </Chip>
              ))}
            </div>
          }
        />
        {demandesFiltrees.length > 0 ? (
          <DataTable
            columns={rattachementEmployeurColumns({ onAccepter: accepterRattachement, onDemanderRefus: refusRattachement.request })}
            data={demandesFiltrees}
            rowKey={(d) => d.id}
          />
        ) : (
          <div className="border border-line bg-white p-8 text-center font-spectral text-base text-slate">
            Aucune demande dans cette catégorie.
          </div>
        )}
        <InfoBanner>
          Un employeur hors réseau n'a pas d'espace propre pour se prononcer : c'est ici que l'admin accepte ou
          refuse, à sa place, le rattachement d'un salarié.
        </InfoBanner>
      </div>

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

      <ConfirmDialog
        open={refusRattachement.isOpen}
        title={demandeEnRefus ? `Refuser le rattachement de ${demandeEnRefus.salarieNom}` : ''}
        description="Le salarié n'est pas rattaché à l'effectif de cet employeur. Il peut retenter une demande."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!refusRattachement.reason.trim()}
        onConfirm={confirmerRefusRattachement}
        onCancel={refusRattachement.cancel}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : ne fait pas partie des effectifs déclarés…"
          value={refusRattachement.reason}
          onChange={(e) => refusRattachement.setReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  )
}
