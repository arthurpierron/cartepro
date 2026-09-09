import { useEffect, useState } from 'react'
import { Badge } from '../../components/badge'
import type { BadgeVariant } from '../../components/badge'
import { Button } from '../../components/button'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { Select } from '../../components/select'
import { ViewHeader } from '../../components/viewheader'
import type { AgreementStatus, Establishment } from './types'
import { fetchPartnerProfile, updatePartnerProfile } from '../../api/partner'
import { fetchCategories } from '../../api/categories'
import { REGIONS } from '../../lib/regions'
import { ApiError } from '../../api/client'

type EditableField = 'commercialName' | 'region' | 'sector' | 'email'

const EDITABLE_FIELDS: EditableField[] = ['commercialName', 'region', 'sector', 'email']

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
  const [categories, setCategories] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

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

  useEffect(() => {
    fetchCategories()
      .then((cats) => setCategories(cats.map((c) => c.nom)))
      .catch(() => {
        // Filtre secondaire à l'affichage : une erreur ici n'empêche pas de consulter ou modifier le reste.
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
  const isModified = EDITABLE_FIELDS.some((key) => draft[key] !== saved[key])

  function updateDraft(patch: Partial<Establishment>) {
    setSaveError(null)
    setDraftEdits({ ...draft, ...patch })
  }

  async function saveChanges() {
    setSaveError(null)
    setSaving(true)
    try {
      const updated = await updatePartnerProfile({
        email: draft.email,
        companyName: draft.commercialName,
        location: draft.region,
        category: draft.sector,
      })
      setLoadingState({ status: 'ready', ...updated })
      setDraftEdits(updated.establishment)
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Les modifications n'ont pas pu être enregistrées.")
    } finally {
      setSaving(false)
    }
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
          {saveError && <InfoBanner color="danger">{saveError}</InfoBanner>}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input label="SIREN" value={saved.siren} readOnly disabled helperText="Non modifiable en ligne." />
            <Input
              label="Raison sociale"
              value={saved.name}
              readOnly
              disabled
              helperText="Non modifiable en ligne."
            />
            <Input
              label="Nom commercial (enseigne)"
              value={draft.commercialName}
              onChange={(e) => updateDraft({ commercialName: e.target.value })}
            />
            <Select
              label="Région"
              options={REGIONS.map((region) => ({ value: region, label: region }))}
              value={draft.region}
              onChange={(e) => updateDraft({ region: e.target.value })}
            />
            <Select
              label="Secteur référencé"
              options={categories.map((category) => ({ value: category, label: category }))}
              value={draft.sector}
              onChange={(e) => updateDraft({ sector: e.target.value })}
            />
            <Input
              label="Courriel de contact"
              type="email"
              value={draft.email}
              onChange={(e) => updateDraft({ email: e.target.value })}
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5">
            <Button type="submit" variant="primary" disabled={!isModified || saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </Button>
          </div>
        </form>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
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
