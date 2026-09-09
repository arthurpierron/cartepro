import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Input } from '../../components/input'
import { Select } from '../../components/select'
import { SearchPicker } from '../../components/searchpicker'
import { StateLabel } from '../../components/stateLabel'
import { fetchCategories } from '../../api/categories'
import { REGIONS } from '../../lib/regions'
import { formatDateFr, formatSiren } from '../../lib/format'
import {
  fetchCompanies,
  fetchEmployeeAccount,
  fetchPartnerAccount,
  updateEmployeeAccount,
  updatePartnerAccount,
} from '../../api/admin'
import { ApiError } from '../../api/client'
import { ACCOUNT_STATUS_COLOR, APPLICATION_STATUS_COLOR } from './types'
import type { Account, AccountDetail, ApplicationStatus } from './types'

const APPROVAL_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: 'En attente',
  approved: 'Approuvé',
  rejected: 'Refusé',
}

interface CompanyOption {
  id: string
  name: string
}

type DetailState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string }

export function AccountDetailDialog({
  account,
  onClose,
  onSaved,
}: {
  account: Account | null
  onClose: () => void
  onSaved: (id: string, patch: Partial<Account>) => void
}) {
  const [detailState, setDetailState] = useState<DetailState>({ status: 'loading' })
  const [draft, setDraft] = useState<AccountDetail | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [companies, setCompanies] = useState<CompanyOption[]>([])
  const [companyPickerOpen, setCompanyPickerOpen] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!account) return
    setSaveError(null)
    // Un employeur créé à la main n'a pas de compte à récupérer : la fiche
    // de la liste (Account) porte déjà tout ce qu'il y a à consulter.
    if (account.role === 'employer') {
      setDraft({ role: 'employer', id: account.id, companyName: account.name, siren: account.identifier })
      setDetailState({ status: 'ready' })
      return
    }
    setDetailState({ status: 'loading' })
    setDraft(null)
    const fetchDetail = account.role === 'employee' ? fetchEmployeeAccount(account.id) : fetchPartnerAccount(account.id)
    fetchDetail
      .then((detail) => {
        setDetailState({ status: 'ready' })
        setDraft(detail)
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "La fiche n'a pas pu être chargée."
        setDetailState({ status: 'error', message })
      })
  }, [account])

  useEffect(() => {
    if (!account || account.role !== 'partner' || categories.length > 0) return
    fetchCategories()
      .then((cats) => setCategories(cats.map((c) => c.nom)))
      .catch(() => {
        // Filtre secondaire à l'affichage : une erreur ici n'empêche pas de modifier le reste.
      })
  }, [account, categories.length])

  function openCompanyPicker() {
    setCompanyPickerOpen(true)
    if (companies.length > 0) return
    fetchCompanies()
      .then((list) => setCompanies(list.map((c) => ({ id: c.id, name: c.companyName }))))
      .catch(() => {
        // Idem : la fiche reste modifiable même si la liste des entreprises échoue à charger.
      })
  }

  async function save() {
    if (!account || !draft) return
    setSaveError(null)
    setSaving(true)
    try {
      if (account.role === 'employee' && draft.role === 'employee') {
        const updated = await updateEmployeeAccount(account.id, {
          email: draft.email,
          firstName: draft.firstName,
          lastName: draft.lastName,
          employerId: draft.companyId,
        })
        onSaved(account.id, { name: `${updated.firstName} ${updated.lastName}`, identifier: updated.email })
      } else if (account.role === 'partner' && draft.role === 'partner') {
        const updated = await updatePartnerAccount(account.id, {
          email: draft.email,
          companyName: draft.companyName,
          companyDescription: draft.companyDescription,
          location: draft.location,
          category: draft.category,
          siren: draft.siren,
          socialPurpose: draft.socialPurpose,
        })
        onSaved(account.id, { name: updated.companyName, identifier: formatSiren(updated.siren) })
      }
      onClose()
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "La mise à jour n'a pas pu être enregistrée.")
    } finally {
      setSaving(false)
    }
  }

  const ready = detailState.status === 'ready' && draft !== null
  const readOnly = account?.role === 'employer'

  return (
    <>
      <ConfirmDialog
        open={account !== null}
        title={account ? account.name : ''}
        confirmLabel={readOnly ? 'Fermer' : saving ? 'Enregistrement…' : 'Enregistrer'}
        confirmVariant={readOnly ? 'secondary' : 'primary'}
        confirmDisabled={readOnly ? false : !ready || saving}
        onConfirm={readOnly ? onClose : save}
        onCancel={readOnly ? undefined : onClose}
      >
        {detailState.status === 'loading' && (
          <div className="font-serif p-4 text-center text-base text-slate">Chargement de la fiche…</div>
        )}

        {detailState.status === 'error' && (
          <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{detailState.message}</div>
        )}

        {account && ready && draft && (
          <div className="flex flex-col gap-4">
            {saveError && (
              <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{saveError}</div>
            )}

            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <span className="text-slate">Statut du compte</span>
              <StateLabel color={ACCOUNT_STATUS_COLOR[account.status]}>{account.status}</StateLabel>
            </div>
            {draft.role !== 'employer' && (
              <div className="flex justify-between gap-4 border-t border-line pt-3">
                <span className="text-slate">{draft.role === 'employee' ? 'Rattachement' : 'Agrément'}</span>
                <StateLabel color={APPLICATION_STATUS_COLOR[draft.status]}>{APPROVAL_STATUS_LABEL[draft.status]}</StateLabel>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <span className="text-slate">Créé le</span>
              <span className="font-medium text-ink tabular-nums">
                {draft.role === 'employer' ? account.createdAt : formatDateFr(new Date(draft.createdAt))}
              </span>
            </div>

            {draft.role !== 'employer' && (
              <Input
                label="Courriel"
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              />
            )}

            {draft.role === 'employer' ? (
              <>
                <Input label="Nom de l'entreprise" value={draft.companyName} readOnly disabled />
                <Input label="SIREN" value={draft.siren} readOnly disabled />
              </>
            ) : draft.role === 'employee' ? (
              <>
                <Input
                  label="Prénom"
                  value={draft.firstName}
                  onChange={(e) => setDraft({ ...draft, firstName: e.target.value })}
                />
                <Input
                  label="Nom"
                  value={draft.lastName}
                  onChange={(e) => setDraft({ ...draft, lastName: e.target.value })}
                />
                <div className="flex flex-col gap-2">
                  <span className="font-sans text-sm font-medium tracking-[0.06em] text-slate uppercase">Entreprise</span>
                  <div className="flex items-center justify-between gap-4 border border-line bg-white px-[1rem] py-[0.8125rem]">
                    <span className="font-sans text-[1.0625rem] text-ink">{draft.companyName}</span>
                    <Button variant="tertiary" size="sm" onClick={openCompanyPicker}>
                      Modifier
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Input
                  label="Nom de l'entreprise"
                  value={draft.companyName}
                  onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                />
                <Input
                  label="Description de l'entreprise"
                  value={draft.companyDescription}
                  onChange={(e) => setDraft({ ...draft, companyDescription: e.target.value })}
                />
                <Input
                  label="Objet social"
                  value={draft.socialPurpose}
                  onChange={(e) => setDraft({ ...draft, socialPurpose: e.target.value })}
                />
                <Input
                  label="SIREN"
                  value={draft.siren}
                  onChange={(e) => setDraft({ ...draft, siren: e.target.value })}
                />
                <Select
                  label="Région"
                  options={REGIONS.map((region) => ({ value: region, label: region }))}
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                />
                <Select
                  label="Catégorie"
                  options={categories.map((c) => ({ value: c, label: c }))}
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                />
              </>
            )}
          </div>
        )}
      </ConfirmDialog>

      <SearchPicker
        open={companyPickerOpen}
        title="Choisir une entreprise"
        items={companies}
        getKey={(c) => c.id}
        matches={(c, query) => c.name.toLowerCase().includes(query)}
        searchPlaceholder="Rechercher une entreprise…"
        emptyMessage="Aucune entreprise trouvée."
        onSelect={(c) => {
          setDraft((prev) => (prev && prev.role === 'employee' ? { ...prev, companyId: c.id, companyName: c.name } : prev))
          setCompanyPickerOpen(false)
        }}
        onClose={() => setCompanyPickerOpen(false)}
        renderItem={(c) => <span className="text-[1.0625rem] text-ink">{c.name}</span>}
      />
    </>
  )
}
