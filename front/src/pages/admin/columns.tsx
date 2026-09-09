import { Button } from '../../components/button'
import { Amount } from '../../components/amount'
import type { Column } from '../../components/datatable'
import { StateLabel } from '../../components/stateLabel'
import { formatEuros } from '../../lib/format'
import { ACCOUNT_STATUS_COLOR, AFFILIATION_STATUS_COLOR, APPLICATION_STATUS_COLOR } from './types'
import type { Account, Beneficiary, EmployerAffiliationRequest, FullApplication } from './types'

export function fullApplicationColumns(handlers: {
  onRequestApproval: (id: string) => void
  onRequestRejection: (id: string) => void
}): Column<FullApplication>[] {
  return [
    {
      key: 'name',
      header: 'Demandeur',
      width: '1fr',
      render: (d) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{d.name}</span>
          <span className="text-[0.8125rem] text-slate">{d.email}</span>
          <span className="text-[0.8125rem] text-slate">{d.socialPurpose}</span>
        </div>
      ),
    },
    { key: 'sector', header: 'Secteur', width: '9rem', render: (d) => <span className="text-sm text-slate">{d.sector}</span> },
    { key: 'siren', header: 'SIREN', width: '8.75rem', render: (d) => <span className="text-sm text-slate tabular-nums">{d.siren}</span> },
    { key: 'submittedOn', header: 'Dépôt', width: '6.875rem', render: (d) => <span className="text-sm text-slate">{d.submittedOn}</span> },
    {
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => {
        if (d.status === 'approved') {
          return (
            <span className="text-sm">
              <StateLabel color={APPLICATION_STATUS_COLOR.approved}>Agréé</StateLabel>
            </span>
          )
        }
        if (d.status === 'rejected') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <StateLabel color={APPLICATION_STATUS_COLOR.rejected}>Refusé</StateLabel>
              </span>
              {d.rejectionReason && <span className="text-[0.8125rem] text-slate">{d.rejectionReason}</span>}
            </div>
          )
        }
        return (
          <div className="flex gap-2">
            <Button variant="primary" size="xs" onClick={() => handlers.onRequestApproval(d.id)}>
              Agréer
            </Button>
            <Button variant="destructive" size="xs" onClick={() => handlers.onRequestRejection(d.id)}>
              Refuser
            </Button>
          </div>
        )
      },
    },
  ]
}

export function accountColumns(handlers: {
  onView: (account: Account) => void
  onRequestSuspension: (id: string) => void
  onReactivate: (id: string) => void
}): Column<Account>[] {
  return [
    {
      key: 'name',
      header: 'Compte',
      width: '1fr',
      render: (a) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{a.name}</span>
          <span className="text-[0.8125rem] text-slate">{a.identifier}</span>
        </div>
      ),
    },
    { key: 'type', header: 'Type', width: '8.75rem', render: (a) => <span className="text-sm text-slate">{a.type}</span> },
    { key: 'createdAt', header: 'Créé le', width: '8.125rem', render: (a) => <span className="text-sm text-slate tabular-nums">{a.createdAt}</span> },
    {
      key: 'status',
      header: 'État',
      width: '6.875rem',
      render: (a) => (
        <span className="text-sm">
          <StateLabel color={ACCOUNT_STATUS_COLOR[a.status]}>{a.status}</StateLabel>
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '13.125rem',
      cardFullWidth: true,
      render: (a) => {
        // Un employeur créé à la main n'a pas de compte (pas de login) :
        // rien à consulter ni à suspendre, juste une fiche entreprise.
        if (a.role === 'employer') {
          return <span className="text-sm text-slate">—</span>
        }
        return (
          <div className="flex gap-2">
            <Button variant="secondary" size="xs" onClick={() => handlers.onView(a)}>
              Consulter
            </Button>
            {a.status === 'Suspendu' ? (
              <Button variant="secondary" size="xs" onClick={() => handlers.onReactivate(a.id)}>
                Réactiver
              </Button>
            ) : (
              <Button variant="destructive" size="xs" onClick={() => handlers.onRequestSuspension(a.id)}>
                Suspendre
              </Button>
            )}
          </div>
        )
      },
    },
  ]
}

export function employerAffiliationRequestColumns(handlers: {
  onApprove: (id: string) => void
  onRequestRejection: (id: string) => void
}): Column<EmployerAffiliationRequest>[] {
  return [
    {
      key: 'employee',
      header: 'Salarié',
      width: '1fr',
      render: (d) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{d.employeeName}</span>
          <span className="text-[0.8125rem] text-slate">{d.employeeEmail}</span>
        </div>
      ),
    },
    { key: 'employer', header: 'Employeur', width: '11rem', render: (d) => <span className="text-sm text-ink">{d.employerName}</span> },
    {
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => {
        if (d.status === 'approved') {
          return (
            <span className="text-sm">
              <StateLabel color={AFFILIATION_STATUS_COLOR.approved}>Acceptée</StateLabel>
            </span>
          )
        }
        if (d.status === 'rejected') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <StateLabel color={AFFILIATION_STATUS_COLOR.rejected}>Refusée</StateLabel>
              </span>
              {d.rejectionReason && <span className="text-[0.8125rem] text-slate">{d.rejectionReason}</span>}
            </div>
          )
        }
        return (
          <div className="flex gap-2">
            <Button variant="primary" size="xs" onClick={() => handlers.onApprove(d.id)}>
              Accepter
            </Button>
            <Button variant="destructive" size="xs" onClick={() => handlers.onRequestRejection(d.id)}>
              Refuser
            </Button>
          </div>
        )
      },
    },
  ]
}

export type CreditState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; amountCents: number }
  | { status: 'error'; message: string }

export function beneficiaryColumns(
  amount: number,
  creditStates: Record<string, CreditState>,
  balances: Record<string, number>,
  onCredit: (beneficiary: Beneficiary) => void,
): Column<Beneficiary>[] {
  return [
    {
      key: 'name',
      header: 'Salarié',
      width: '1fr',
      render: (b) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{b.name}</span>
          <span className="text-[0.8125rem] text-slate">{b.email}</span>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'Solde actuel',
      width: '8.75rem',
      align: 'right',
      render: (b) => (
        <Amount className="justify-end">
          <span className="text-slate tabular-nums">{b.id in balances ? formatEuros(balances[b.id]! / 100) : '—'}</span>
        </Amount>
      ),
    },
    {
      key: 'amount',
      header: 'Montant à créditer',
      width: '9.5rem',
      align: 'right',
      render: () => <Amount className="justify-end">{formatEuros(amount)}</Amount>,
    },
    {
      key: 'action',
      header: 'Action',
      width: '13.125rem',
      cardFullWidth: true,
      render: (b) => {
        const state = creditStates[b.id] ?? { status: 'idle' }

        if (state.status === 'done') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <StateLabel color="success">Crédité</StateLabel>
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-[0.8125rem] text-slate tabular-nums">+{formatEuros(state.amountCents / 100)}</span>
                <span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
                <Button variant="tertiary" size="xs" onClick={() => onCredit(b)}>
                  Recréditer
                </Button>
              </div>
            </div>
          )
        }

        if (state.status === 'error') {
          return (
            <div className="flex flex-col gap-1">
              <span className="text-[0.8125rem] text-danger">{state.message}</span>
              <Button variant="destructive" size="xs" onClick={() => onCredit(b)}>
                Réessayer
              </Button>
            </div>
          )
        }

        return (
          <Button variant="primary" size="xs" disabled={amount <= 0 || state.status === 'loading'} onClick={() => onCredit(b)}>
            {state.status === 'loading' ? 'Envoi…' : 'Créditer'}
          </Button>
        )
      },
    },
  ]
}
