import { useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { ViewHeader } from '../../components/viewheader'
import { compteColumns } from './columns'
import { COMPTES } from './mockData'
import { addEmployer } from '../../api/admin'
import type { EmployerData } from '../../types/employer'
import { InfoBanner } from '../../components/infobanner'

export function ComptesView({
  onConsulter,
}: {
  onConsulter: () => void
}) {
  const [createEmployer, setCreateEmployer] = useState(false);
  const [newEmployer, setNewEmployer] = useState<EmployerData>({ companyName: '', siren: '' });
  const [createError, setCreateError] = useState<string | null>(null);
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

  const handleSubmitNewEmployer = async () => {
    try {
      const data = await addEmployer(newEmployer);
      console.log('Employeur créé avec succès:', data);
    } catch (error) {
      console.error('Erreur lors de la création de l\'employeur:', error);
      setCreateError(error instanceof Error ? error.message : 'Une erreur inconnue est survenue');
    } finally {
      setCreateEmployer(false);
    }
  };

  return (
    <>
      <ViewHeader
        title="Gestion des comptes"
        subtitle="Comptes salariés, partenaires et employeurs."
        action={
          <div className="flex flex-wrap gap-2 sm:items-center sm:gap-4">
            <Button variant="secondary" onClick={() => setCreateEmployer(true)}>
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
        open={createEmployer}
        title="Nouvel employeur"
        description="Sans convention préalable : un employeur créé ici démarre à 0 salarié inscrit, à compléter au fil des rattachements."
        confirmLabel="Créer l'employeur"
        confirmVariant="primary"
        onConfirm={handleSubmitNewEmployer}
        onCancel={() => setCreateEmployer(false)}
      >
        <div className="flex flex-col gap-4">
          {createError && (
            <InfoBanner color='danger'>
              {createError}
            </InfoBanner>
          )}
          <Input
            label="Nom de l'entreprise"
            placeholder="Entreprise Dupont"
            value={newEmployer.companyName}
            onChange={(e) => setNewEmployer({ ...newEmployer, companyName: e.target.value })}
          />
          <Input
            label="SIREN"
            placeholder="0000000000"
            value={newEmployer.siren}
            onChange={(e) => setNewEmployer({ ...newEmployer, siren: e.target.value })}
          />
        </div>
      </ConfirmDialog>
    </>
  )
}
