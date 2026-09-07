import { useState } from 'react'
import { Button } from '../../components/button'
import { Chip } from '../../components/chip'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { InfoBanner } from '../../components/infobanner'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { ViewHeader } from '../../components/viewheader'
import { compteColumns, rattachementEmployeurColumns } from './columns'
import { formatDateFr, formatSiren } from '../../lib/format'
import { COMPTES, DEMANDES_RATTACHEMENT_EMPLOYEUR, EMPLOYEURS_HORS_RESEAU } from './mockData'
import { CATALOGUE } from '../../lib/catalog'
import type { Employeur } from '../../lib/catalog'
import type { StatutAffiliation } from './types'

const STATUT_FILTRES: { key: StatutAffiliation; label: string }[] = [
  { key: 'en_attente', label: 'En attente' },
  { key: 'acceptee', label: 'Acceptées' },
  { key: 'refusee', label: 'Refusées' },
]

export function ComptesView({
  onConsulter,
  employeursCrees,
  onCreerEmployeur,
}: {
  onConsulter: () => void
  employeursCrees: Employeur[]
  onCreerEmployeur: (employeur: Employeur) => void
}) {
  const [comptes, setComptes] = useState(COMPTES)
  const suspension = useConfirmAction<string>()

  const [demandes, setDemandes] = useState(DEMANDES_RATTACHEMENT_EMPLOYEUR)
  const [filtre, setFiltre] = useState<StatutAffiliation>('en_attente')
  const refusRattachement = useConfirmAction<string>()

  const [creationOuverte, setCreationOuverte] = useState(false)
  const [nouveauNom, setNouveauNom] = useState('')
  const [nouveauSiren, setNouveauSiren] = useState('')

  const compteEnSuspension = comptes.find((c) => c.identifiant === suspension.pendingId) ?? null
  const demandeEnRefus = demandes.find((d) => d.id === refusRattachement.pendingId) ?? null
  const demandesFiltrees = demandes.filter((d) => d.statut === filtre)

  const tousLesEmployeurs = [...CATALOGUE, ...EMPLOYEURS_HORS_RESEAU, ...employeursCrees]
  const sirenSaisi = nouveauSiren.replace(/\D/g, '')
  const sirenValide = sirenSaisi.length === 9
  const sirenDejaUtilise = sirenValide && tousLesEmployeurs.some((e) => e.siren.replace(/\D/g, '') === sirenSaisi)
  const nomValide = nouveauNom.trim() !== ''

  function confirmerSuspension() {
    suspension.confirm((identifiant) => {
      setComptes((prev) => prev.map((c) => (c.identifiant === identifiant ? { ...c, etat: 'Suspendu' } : c)))
    })
  }

  function reactiver(identifiant: string) {
    setComptes((prev) => prev.map((c) => (c.identifiant === identifiant ? { ...c, etat: 'Actif' } : c)))
  }

  function accepterRattachement(id: string) {
    setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'acceptee' } : d)))
  }

  function confirmerRefusRattachement() {
    refusRattachement.confirm((id, motif) => {
      setDemandes((prev) => prev.map((d) => (d.id === id ? { ...d, statut: 'refusee', motifRefus: motif } : d)))
    })
  }

  function creerEmployeur() {
    onCreerEmployeur({
      nom: nouveauNom.trim(),
      siren: formatSiren(nouveauSiren),
      conventionSignee: formatDateFr(new Date()),
      salariesInscrits: 0,
    })
    setNouveauNom('')
    setNouveauSiren('')
    setCreationOuverte(false)
  }

  return (
    <>
      <ViewHeader
        title="Gestion des comptes"
        subtitle="Comptes salariés, partenaires et employeurs."
        action={
          <Input
            label="Rechercher un compte, un SIRET ou un courriel"
            hideLabel
            placeholder="Rechercher un compte, un SIRET, un courriel"
            className="w-full sm:w-[22.5rem]"
          />
        }
      />
      <DataTable
        columns={compteColumns({ onConsulter, onDemanderSuspension: suspension.request, onReactiver: reactiver })}
        data={comptes}
        rowKey={(c) => c.identifiant}
      />

      <ConfirmDialog
        open={suspension.isOpen}
        title={compteEnSuspension ? `Suspendre le compte de ${compteEnSuspension.nom}` : ''}
        description="Le titulaire perd l'accès à son compte jusqu'à réactivation. L'action est conservée dans le journal des actions."
        confirmLabel="Confirmer la suspension"
        confirmDisabled={!suspension.reason.trim()}
        onConfirm={confirmerSuspension}
        onCancel={suspension.cancel}
      >
        <Input
          label="Motif de la suspension"
          placeholder="Ex. : usage non conforme, signalement partenaire…"
          value={suspension.reason}
          onChange={(e) => suspension.setReason(e.target.value)}
        />
      </ConfirmDialog>

      <ViewHeader
        title="Employeurs"
        subtitle="Entreprises qui financent des abondements sans être elles-mêmes partenaires référencées."
        action={
          <Button variant="secondary" onClick={() => setCreationOuverte(true)}>
            Nouvel employeur
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="font-marianne text-base font-bold text-blue-deep">Demandes de rattachement</span>
          <div className="flex flex-wrap gap-2">
            {STATUT_FILTRES.map(({ key, label }) => (
              <Chip key={key} active={key === filtre} onClick={() => setFiltre(key)}>
                {label} · {demandes.filter((d) => d.statut === key).length}
              </Chip>
            ))}
          </div>
        </div>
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

      <ConfirmDialog
        open={creationOuverte}
        title="Nouvel employeur"
        description="Sans convention préalable : un employeur créé ici démarre à 0 salarié inscrit, à compléter au fil des rattachements."
        confirmLabel="Créer l'employeur"
        confirmVariant="primary"
        confirmDisabled={!nomValide || !sirenValide || sirenDejaUtilise}
        onConfirm={creerEmployeur}
        onCancel={() => setCreationOuverte(false)}
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nom de l'entreprise"
            placeholder="Ex. : Solaris SA"
            value={nouveauNom}
            onChange={(e) => setNouveauNom(e.target.value)}
          />
          <Input
            label="SIREN"
            placeholder="9 chiffres"
            value={nouveauSiren}
            onChange={(e) => setNouveauSiren(e.target.value)}
            error={
              sirenDejaUtilise
                ? 'Ce SIREN correspond déjà à un employeur existant.'
                : nouveauSiren.length > 0 && !sirenValide
                  ? 'Le SIREN compte 9 chiffres.'
                  : undefined
            }
          />
        </div>
      </ConfirmDialog>
    </>
  )
}
