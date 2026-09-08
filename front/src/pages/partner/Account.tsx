import { useEffect, useState } from 'react'
import { Badge } from '../../components/badge'
import type { BadgeVariant } from '../../components/badge'
import { Button } from '../../components/button'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import type { AgreementStatus, Establishment } from './types'
import { fetchPartnerProfile } from '../../api/partner'
import { ApiError } from '../../api/client'

const FIELDS: { key: keyof Omit<Establishment, 'siren'>; label: string; type?: string }[] = [
  { key: 'name', label: 'Raison sociale' },
  { key: 'commercialName', label: 'Nom commercial (enseigne)' },
  { key: 'region', label: 'Région' },
  { key: 'sector', label: 'Secteur référencé' },
  { key: 'email', label: 'Courriel de contact', type: 'email' },
]

const AGREEMENT_BADGE: Record<AgreementStatus, BadgeVariant> = {
  Agréé: 'success',
  'En attente': 'warning',
  Refusé: 'danger',
  Archivé: 'neutral',
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; establishment: Establishment; agreementStatus: AgreementStatus }
  | { status: 'error'; message: string }

export function Account() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [draftEdits, setDraftEdits] = useState<Establishment | null>(null)

  useEffect(() => {
    fetchPartnerProfile()
      .then(({ establishment, agreementStatus }) => {
        setLoadingState({ status: 'ready', establishment, agreementStatus })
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

  const { establishment: saved, agreementStatus } = loadingState
  const draft = draftEdits ?? saved
  const isModified = FIELDS.some(({ key }) => draft[key] !== saved[key])

  function saveChanges() {
    setLoadingState((prev) => (prev.status === 'ready' && draftEdits ? { ...prev, establishment: draftEdits } : prev))
  }

  return (
    <div className="w-full flex flex-col gap-7">
      <ViewHeader title="Établissement" subtitle="Coordonnées transmises à l'administration du dispositif." />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <form
          className="flex flex-col gap-6 border border-line bg-white p-6"
          onSubmit={(e) => {
            e.preventDefault()
            saveChanges()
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
            <Badge variant={AGREEMENT_BADGE[agreementStatus]} className="self-start">
              {agreementStatus}
            </Badge>
          </div>
          <InfoBanner>Les habilitations sont consultables par l'administration au journal des actions.</InfoBanner>
        </aside>
      </div>
    </div>
  )
}
