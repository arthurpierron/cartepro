import { useEffect, useState } from 'react'
import { DataTable } from '../../components/datatable'
import { ViewHeader } from '../../components/viewheader'
import { fetchEmployeeTransactions } from '../../api/employee'
import { ApiError } from '../../api/client'
import { HISTORIQUE_COLUMNS } from './columns'
import type { TransactionEmploye } from './types'

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; transactions: TransactionEmploye[] }
  | { status: 'error'; message: string }

export function History() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })

  useEffect(() => {
    fetchEmployeeTransactions()
      .then((transactions) => setLoadingState({ status: 'ready', transactions }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Votre historique n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <ViewHeader title="Historique" subtitle="Transactions effectuées avec votre Carte Pro." />

      {loadingState.status === 'loading' && (
        <div className="font-serif p-8 text-center text-base text-slate">Chargement de l'historique…</div>
      )}

      {loadingState.status === 'error' && (
        <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
          {loadingState.message}
        </div>
      )}

      {loadingState.status === 'ready' && (
        <DataTable columns={HISTORIQUE_COLUMNS} data={loadingState.transactions} rowKey={(t) => t.reference} />
      )}
    </div>
  )
};
