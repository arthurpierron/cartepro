import { useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { ViewHeader } from '../../components/viewheader'
import { compteColumns } from './columns'
import { COMPTES } from './mockData'

export function ComptesView({ onConsulter }: { onConsulter: () => void }) {
  const [comptes, setComptes] = useState(COMPTES)
  const suspension = useConfirmAction<string>()

  const compteEnSuspension = comptes.find((c) => c.identifiant === suspension.pendingId) ?? null

  function confirmerSuspension() {
    suspension.confirm((identifiant) => {
      setComptes((prev) => prev.map((c) => (c.identifiant === identifiant ? { ...c, etat: 'Suspendu' } : c)))
    })
  }

  function reactiver(identifiant: string) {
    setComptes((prev) => prev.map((c) => (c.identifiant === identifiant ? { ...c, etat: 'Actif' } : c)))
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
    </>
  )
}
