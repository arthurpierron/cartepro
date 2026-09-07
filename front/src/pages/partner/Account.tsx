import { useEffect, useState } from 'react'
import { Badge } from '../../components/badge'
import type { BadgeVariant } from '../../components/badge'
import { Button } from '../../components/button'
import { Chip } from '../../components/chip'
import { ConfirmDialog } from '../../components/confirmdialog'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { ROLES_HABILITATION, UTILISATEURS_HABILITES } from './mockData'
import type { Agrement, Etablissement, StatutAgrement, UtilisateurHabilite } from './types'
import { fetchPartnerProfile } from '../../api/partner'
import { ApiError } from '../../api/client'

const CHAMPS: { key: keyof Omit<Etablissement, 'siren'>; label: string; type?: string }[] = [
  { key: 'raisonSociale', label: 'Raison sociale' },
  { key: 'adresse', label: "Adresse de l'établissement" },
  { key: 'secteur', label: 'Secteur référencé' },
  { key: 'courriel', label: 'Courriel de contact', type: 'email' },
]

const AGREMENT_BADGE: Record<StatutAgrement, BadgeVariant> = {
  Agréé: 'success',
  'En attente': 'warning',
  Refusé: 'danger',
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; etablissement: Etablissement; agrement: Agrement }
  | { status: 'error'; message: string }

export function Account() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [brouillon, setBrouillon] = useState<Etablissement | null>(null)
  const [confirmationOuverte, setConfirmationOuverte] = useState(false)
  const [utilisateurs, setUtilisateurs] = useState(UTILISATEURS_HABILITES)
  const [ajoutOuvert, setAjoutOuvert] = useState(false)
  const [nouveauNom, setNouveauNom] = useState('')
  const [nouveauRole, setNouveauRole] = useState(ROLES_HABILITATION[0])

  useEffect(() => {
    fetchPartnerProfile()
      .then(({ etablissement, agrement }) => {
        setLoadingState({ status: 'ready', etablissement, agrement })
        setBrouillon(etablissement)
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "La fiche établissement n'a pas pu être chargée."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  if (loadingState.status === 'loading') {
    return <div className="font-spectral p-8 text-center text-base text-slate">Chargement de la fiche établissement…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-spectral border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  const { etablissement: enregistre, agrement } = loadingState
  const draft = brouillon ?? enregistre
  const modifie = CHAMPS.some(({ key }) => draft[key] !== enregistre[key])
  const ibanModifie = draft.iban !== enregistre.iban

  function enregistrerModifications() {
    setLoadingState((prev) => (prev.status === 'ready' && brouillon ? { ...prev, etablissement: brouillon } : prev))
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
    <div className="w-full flex flex-col gap-7">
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
            <Input label="SIREN" value={enregistre.siren} readOnly disabled helperText="Non modifiable en ligne." />
            {CHAMPS.map(({ key, label, type }) => (
              <Input
                key={key}
                label={label}
                type={type}
                value={draft[key]}
                onChange={(e) => setBrouillon({ ...draft, [key]: e.target.value })}
                helperText={key === 'iban' && ibanModifie ? 'Sera vérifié par l’administration avant prise d’effet.' : undefined}
              />
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5">
            <Button type="submit" variant="primary" disabled={!modifie}>
              Enregistrer les modifications
            </Button>
          </div>
        </form>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 border border-line bg-white p-5.5">
            <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Statut du compte
            </span>
            <Badge variant={AGREMENT_BADGE[agrement.etat]} className="self-start">
              {agrement.etat}
            </Badge>
            <div className="font-spectral flex flex-col gap-1 text-[0.9375rem] text-slate">
              <span>Agrément délivré le {agrement.delivreLe ?? '—'}</span>
              <span>Renouvellement le {agrement.renouvellementLe ?? '—'}</span>
              <span>Référence dossier : {agrement.referenceDossier ?? '—'}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 border border-line bg-white p-5.5">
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
            <span className="font-medium text-blue-deep tabular-nums">{draft.iban}</span>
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
    </div>
  )
}
