import { useEffect, useState } from 'react'
import { Badge } from '../../components/badge'
import type { BadgeVariant } from '../../components/badge'
import { Button } from '../../components/button'
import { ConfirmDialog } from '../../components/confirmdialog'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import type { Agreement, AgreementStatus, Establishment } from './types'
import { fetchPartnerProfile } from '../../api/partner'
import { ApiError } from '../../api/client'

const FIELDS: { key: keyof Omit<Establishment, 'siren'>; label: string; type?: string }[] = [
  { key: 'name', label: 'Raison sociale' },
  { key: 'address', label: "Adresse de l'établissement" },
  { key: 'sector', label: 'Secteur référencé' },
  { key: 'email', label: 'Courriel de contact', type: 'email' },
]

const AGREEMENT_BADGE: Record<AgreementStatus, BadgeVariant> = {
  Agréé: 'success',
  'En attente': 'warning',
  Refusé: 'danger',
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; establishment: Establishment; agreement: Agreement }
  | { status: 'error'; message: string }

export function Account() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [draftEdits, setDraftEdits] = useState<Establishment | null>(null)
  const [confirmationOpen, setConfirmationOpen] = useState(false)

  useEffect(() => {
    fetchPartnerProfile()
      .then(({ establishment, agreement }) => {
        setLoadingState({ status: 'ready', establishment, agreement })
        setDraftEdits(establishment)
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "La fiche établissement n'a pas pu être chargée."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  if (loadingState.status === 'loading') {
    return <div className="font-serif p-8 text-center text-base text-slate">Chargement de la fiche établissement…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  const { establishment: saved, agreement } = loadingState
  const draft = draftEdits ?? saved
  const isModified = FIELDS.some(({ key }) => draft[key] !== saved[key])
  const ibanChanged = draft.iban !== saved.iban

  function saveChanges() {
    setLoadingState((prev) => (prev.status === 'ready' && draftEdits ? { ...prev, establishment: draftEdits } : prev))
    setConfirmationOpen(false)
  }

  return (
    <div className="w-full flex flex-col gap-7">
      <ViewHeader title="Établissement" subtitle="Coordonnées transmises à l'administration du dispositif." />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <form
          className="flex flex-col gap-6 border border-line bg-white p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (ibanChanged) setConfirmationOpen(true)
            else saveChanges()
          }}
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input label="SIREN" value={saved.siren} readOnly disabled helperText="Non modifiable en ligne." />
            {FIELDS.map(({ key, label, type }) => (
              <Input
                key={key}
                label={label}
                type={type}
                value={draft[key]}
                onChange={(e) => setDraftEdits({ ...draft, [key]: e.target.value })}
                helperText={key === 'iban' && ibanChanged ? 'Sera vérifié par l’administration avant prise d’effet.' : undefined}
              />
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5">
            <Button type="submit" variant="primary" disabled={!isModified}>
              Enregistrer les modifications
            </Button>
          </div>
        </form>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 border border-line bg-white p-5.5">
            <span className="font-sans text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Statut du compte
            </span>
            <Badge variant={AGREEMENT_BADGE[agreement.status]} className="self-start">
              {agreement.status}
            </Badge>
            <div className="font-serif flex flex-col gap-1 text-[0.9375rem] text-slate">
              <span>Agrément délivré le {agreement.issuedOn ?? '—'}</span>
              <span>Renouvellement le {agreement.renewalOn ?? '—'}</span>
              <span>Référence dossier : {agreement.fileReference ?? '—'}</span>
            </div>
          </div>
          <InfoBanner>Les habilitations sont consultables par l'administration au journal des actions.</InfoBanner>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmationOpen}
        title="Modifier l'IBAN de versement"
        description="Les versements sont suspendus jusqu'à la vérification du nouvel IBAN par l'administration."
        confirmLabel="Confirmer la modification"
        onConfirm={saveChanges}
        onCancel={() => setConfirmationOpen(false)}
      >
        <div className="font-sans flex flex-col gap-2 border border-line bg-paper p-4 text-[0.9375rem]">
          <div className="flex flex-col gap-0.5">
            <span className="text-[0.8125rem] text-slate">Actuel</span>
            <span className="text-ink line-through tabular-nums">{saved.iban}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[0.8125rem] text-slate">Nouveau</span>
            <span className="font-medium text-blue-deep tabular-nums">{draft.iban}</span>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
