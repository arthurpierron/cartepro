import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { ViewHeader } from '../../components/viewheader'
import { accountColumns } from './columns'
import { AccountDetailDialog } from './AccountDetailDialog'
import { InfoBanner } from '../../components/infobanner'
import { addEmployer, fetchAccounts, reactivateAccount, suspendAccount } from '../../api/admin'
import { ApiError } from '../../api/client'
import type { EmployerData } from '../../types/employer'
import type { Account } from './types'

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; accounts: Account[]; total: number }
  | { status: 'error'; message: string }

export function AccountsView() {
  const [createEmployer, setCreateEmployer] = useState(false)
  const [newEmployer, setNewEmployer] = useState<EmployerData>({ companyName: '', siren: '' })
  const [createError, setCreateError] = useState<string | null>(null)

  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [actionError, setActionError] = useState<string | null>(null)
  const [viewedAccount, setViewedAccount] = useState<Account | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const suspension = useConfirmAction<string>()

  useEffect(() => {
    setLoadingState({ status: 'loading' })
    fetchAccounts(page, search.trim() || undefined)
      .then(({ accounts, total }) => setLoadingState({ status: 'ready', accounts, total }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les comptes n'ont pas pu être chargés."
        setLoadingState({ status: 'error', message })
      })
  }, [page, search])

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  const accounts = loadingState.status === 'ready' ? loadingState.accounts : []
  const total = loadingState.status === 'ready' ? loadingState.total : 0
  const accountBeingSuspended = accounts.find((a) => a.id === suspension.pendingId) ?? null

  async function confirmSuspension() {
    suspension.confirm(async (id, reason) => {
      setActionError(null)
      const account = accounts.find((a) => a.id === id)
      if (!account) return
      try {
        await suspendAccount(id, account.role, reason)
        setLoadingState((prev) =>
          prev.status === 'ready'
            ? { ...prev, accounts: prev.accounts.map((a) => (a.id === id ? { ...a, status: 'Suspendu' } : a)) }
            : prev,
        )
      } catch (err) {
        setActionError(err instanceof ApiError ? err.message : "La suspension n'a pas pu être enregistrée.")
      }
    })
  }

  function handleAccountSaved(id: string, patch: Partial<Account>) {
    setLoadingState((prev) =>
      prev.status === 'ready'
        ? { ...prev, accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }
        : prev,
    )
  }

  async function reactivate(id: string) {
    setActionError(null)
    const account = accounts.find((a) => a.id === id)
    if (!account) return
    try {
      await reactivateAccount(id, account.role)
      setLoadingState((prev) =>
        prev.status === 'ready'
          ? { ...prev, accounts: prev.accounts.map((a) => (a.id === id ? { ...a, status: 'Actif' } : a)) }
          : prev,
      )
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "La réactivation n'a pas pu être enregistrée.")
    }
  }

  const handleSubmitNewEmployer = async () => {
    try {
      await addEmployer(newEmployer)
      setNewEmployer({ companyName: '', siren: '' })
      setCreateEmployer(false)
      // Trié par date de création décroissante côté back : le nouvel
      // employeur remonte en tête de la page 1.
      if (page === 1) {
        const { accounts: refreshed, total: refreshedTotal } = await fetchAccounts(1)
        setLoadingState({ status: 'ready', accounts: refreshed, total: refreshedTotal })
      } else {
        setPage(1)
      }
    } catch (error) {
      setCreateError(error instanceof ApiError ? error.message : 'Une erreur inconnue est survenue')
    }
  }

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
              value={search}
              onChange={(e) => updateSearch(e.target.value)}
              className="w-full sm:w-90"
            />
          </div>
        }
      />

      {actionError && (
        <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">
          {actionError}
        </div>
      )}

      {loadingState.status === 'loading' && (
        <div className="font-serif p-8 text-center text-base text-slate">Chargement des comptes…</div>
      )}

      {loadingState.status === 'error' && (
        <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
          {loadingState.message}
        </div>
      )}

      {loadingState.status === 'ready' && (
        <DataTable
          columns={accountColumns({ onView: setViewedAccount, onRequestSuspension: suspension.request, onReactivate: reactivate })}
          data={accounts}
          pageSize={10}
          pagination={{ page, totalItems: total, onPageChange: setPage }}
          rowKey={(a) => a.id}
        />
      )}

      <AccountDetailDialog
        account={viewedAccount}
        onClose={() => setViewedAccount(null)}
        onSaved={handleAccountSaved}
      />

      <ConfirmDialog
        open={suspension.isOpen}
        title={accountBeingSuspended ? `Suspendre le compte de ${accountBeingSuspended.name}` : ''}
        description={
          accountBeingSuspended?.role === 'employer'
            ? "Aucun salarié ne pourra plus s'inscrire avec le SIREN de cet employeur jusqu'à réactivation. Les salariés déjà rattachés ne sont pas affectés."
            : "Le titulaire perd l'accès à son compte jusqu'à réactivation. L'action est conservée dans le journal des actions."
        }
        confirmLabel="Confirmer la suspension"
        confirmDisabled={!suspension.reason.trim()}
        onConfirm={confirmSuspension}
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
            <InfoBanner color="danger">
              {createError}
            </InfoBanner>
          )}
          <Input
            label="Nom de l'entreprise"
            placeholder="Entreprise Dupont"
            value={newEmployer.companyName}
            onChange={(e) => setNewEmployer({...newEmployer, companyName: e.target.value})}
          />
          <Input
            label="SIREN"
            placeholder="0000000000"
            value={newEmployer.siren}
            onChange={(e) => setNewEmployer({...newEmployer, siren: e.target.value})}
          />
        </div>
      </ConfirmDialog>
    </>
  )
}
