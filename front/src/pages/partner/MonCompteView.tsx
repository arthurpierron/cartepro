import { useState } from 'react'
import { Badge } from '../../components/badge'
import { Button } from '../../components/button'
import { Chip } from '../../components/chip'
import { ConfirmDialog } from '../../components/confirmdialog'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { AGREMENT, ETABLISSEMENT, ROLES_HABILITATION, UTILISATEURS_HABILITES } from './mockData'
import type { Etablissement, UtilisateurHabilite } from './types'

const CHAMPS: { key: keyof Omit<Etablissement, 'siret'>; label: string; type?: string }[] = [
  { key: 'raisonSociale', label: 'Raison sociale' },
  { key: 'adresse', label: "Adresse de l'établissement" },
  { key: 'secteur', label: 'Secteur référencé' },
  { key: 'iban', label: 'IBAN de versement' },
  { key: 'courriel', label: 'Courriel de contact', type: 'email' },
]

export function MonCompteView() {
  const [enregistre, setEnregistre] = useState(ETABLISSEMENT)
  const [brouillon, setBrouillon] = useState(ETABLISSEMENT)
  const [confirmationOuverte, setConfirmationOuverte] = useState(false)
  const [utilisateurs, setUtilisateurs] = useState(UTILISATEURS_HABILITES)
  const [ajoutOuvert, setAjoutOuvert] = useState(false)
  const [nouveauNom, setNouveauNom] = useState('')
  const [nouveauRole, setNouveauRole] = useState(ROLES_HABILITATION[0])

  const modifie = CHAMPS.some(({ key }) => brouillon[key] !== enregistre[key])
  const ibanModifie = brouillon.iban !== enregistre.iban

  function enregistrerModifications() {
    setEnregistre(brouillon)
    setConfirmationOuverte(false)
  }

  function ajouterUtilisateur() {
    const utilisateur: UtilisateurHabilite = {
      id: `u-${Date.now()}`,
      nom: nouveauNom.trim(),
      role: nouveauRole,
    }
    setUtilisateurs((prev) => [...prev, utilisateur])
    setNouveauNom('')
    setNouveauRole(ROLES_HABILITATION[0])
    setAjoutOuvert(false)
  }

  return (
    <>
      <ViewHeader title="Établissement" subtitle="Coordonnées transmises à l'administration du dispositif." />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <form
          className="flex flex-col gap-6 border border-line bg-white p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (ibanModifie) setConfirmationOuverte(true)
            else enregistrerModifications()
          }}
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input label="SIRET" value={enregistre.siret} readOnly disabled helperText="Non modifiable en ligne." />
            {CHAMPS.map(({ key, label, type }) => (
              <Input
                key={key}
                label={label}
                type={type}
                value={brouillon[key]}
                onChange={(e) => setBrouillon((prev) => ({ ...prev, [key]: e.target.value }))}
                helperText={key === 'iban' && ibanModifie ? 'Sera vérifié par l’administration avant prise d’effet.' : undefined}
              />
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5">
            <Button type="submit" variant="primary" disabled={!modifie}>
              Enregistrer les modifications
            </Button>
            <span className="font-spectral text-[0.9375rem] text-slate">
              Toute modification de l'IBAN déclenche une vérification par l'administration.
            </span>
          </div>
        </form>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 border border-line bg-white p-[1.375rem]">
            <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Statut du compte
            </span>
            <Badge variant="success" className="self-start">
              {AGREMENT.etat}
            </Badge>
            <div className="font-spectral flex flex-col gap-1 text-[0.9375rem] text-slate">
              <span>Agrément délivré le {AGREMENT.delivreLe}</span>
              <span>Renouvellement le {AGREMENT.renouvellementLe}</span>
              <span>Référence dossier : {AGREMENT.referenceDossier}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 border border-line bg-white p-[1.375rem]">
            <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Utilisateurs habilités
            </span>
            {utilisateurs.map((u) => (
              <div key={u.id} className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
                <span className="font-marianne text-[0.9375rem] text-ink">{u.nom}</span>
                <span className="font-marianne text-[0.8125rem] text-slate">{u.role}</span>
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setAjoutOuvert(true)}>
              Ajouter un utilisateur
            </Button>
          </div>

          <InfoBanner>Les habilitations sont consultables par l'administration au journal des actions.</InfoBanner>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmationOuverte}
        title="Modifier l'IBAN de versement"
        description="Les versements sont suspendus jusqu'à la vérification du nouvel IBAN par l'administration."
        confirmLabel="Confirmer la modification"
        onConfirm={enregistrerModifications}
        onCancel={() => setConfirmationOuverte(false)}
      >
        <div className="font-marianne flex flex-col gap-2 border border-line bg-paper p-4 text-[0.9375rem]">
          <div className="flex flex-col gap-0.5">
            <span className="text-[0.8125rem] text-slate">Actuel</span>
            <span className="text-ink line-through tabular-nums">{enregistre.iban}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[0.8125rem] text-slate">Nouveau</span>
            <span className="font-medium text-blue-deep tabular-nums">{brouillon.iban}</span>
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={ajoutOuvert}
        title="Ajouter un utilisateur habilité"
        description="Cet utilisateur pourra encaisser des paiements au nom de l'établissement."
        confirmLabel="Ajouter l'utilisateur"
        confirmVariant="primary"
        confirmDisabled={!nouveauNom.trim()}
        onConfirm={ajouterUtilisateur}
        onCancel={() => setAjoutOuvert(false)}
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nom de l'utilisateur"
            placeholder="Ex. : M. Doré"
            value={nouveauNom}
            onChange={(e) => setNouveauNom(e.target.value)}
          />
          <fieldset className="flex flex-col gap-2 border-0 p-0">
            <legend className="font-marianne text-sm font-medium tracking-[0.06em] text-slate uppercase">Rôle</legend>
            <div className="flex flex-wrap gap-2 pt-1">
              {ROLES_HABILITATION.map((role) => (
                <Chip key={role} active={role === nouveauRole} onClick={() => setNouveauRole(role)}>
                  {role}
                </Chip>
              ))}
            </div>
          </fieldset>
        </div>
      </ConfirmDialog>
    </>
  )
}
