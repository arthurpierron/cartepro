import { useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { ViewHeader } from '../../components/viewheader'
import { compteColumns } from './columns'
import { formatDateFr, formatSiren } from '../../lib/format'
import { COMPTES, EMPLOYEURS_HORS_RESEAU } from './mockData'
import { CATALOGUE } from '../../lib/catalog'
import type { Employeur } from '../../lib/catalog'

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

  const [creationOuverte, setCreationOuverte] = useState(false)
  const [nouveauNom, setNouveauNom] = useState('')
  const [nouveauSiren, setNouveauSiren] = useState('')

  const compteEnSuspension = comptes.find((c) => c.identifiant === suspension.pendingId) ?? null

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
          <div className="flex flex-wrap gap-2 sm:items-center sm:gap-4">
            <Button variant="secondary" onClick={() => setCreationOuverte(true)}>
              Nouvel employeur
            </Button>
            <Input
              placeholder="Rechercher un nom de compte"
              className="w-full sm:w-90"
            />
          </div>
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
