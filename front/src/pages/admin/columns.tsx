import { Button } from '../../components/button'
import { Amount } from '../../components/amount'
import type { Column } from '../../components/datatable'
import { StateLabel } from '../../components/stateLabel'
import { formatEuros } from '../../lib/format'
import { ACCOUNT_STATUS_COLOR } from './types'
import type { Account, AffiliationStatus, ApplicationStatus, Beneficiary, EmployerAffiliationRequest, FullApplication } from './types'

export function fullApplicationColumns(
  filter: ApplicationStatus,
  handlers: {
    onRequestApproval: (id: string) => void
    onRequestRejection: (id: string) => void
  },
): Column<FullApplication>[] {
  const columns: Column<FullApplication>[] = [
    {
      key: 'name',
      header: 'Demandeur',
      width: '1fr',
      render: (d) => (
        // max-w borne la contribution de ce bloc au calcul de largeur de la
        // ligne (DataTable rend chaque ligne en w-max) : sans ça, un nom sans
        // espaces suffisamment long forcerait toute la ligne (et les colonnes
        // suivantes) à déborder au lieu de tronquer avec l'ellipse.
        <div className="flex max-w-[24rem] min-w-0 flex-col gap-0.5">
          <span className="truncate text-ink">{d.name}</span>
          <span className="truncate text-[0.8125rem] text-slate">{d.email}</span>
          <span className="truncate text-[0.8125rem] text-slate">{d.socialPurpose}</span>
        </div>
      ),
    },
    { key: 'sector', header: 'Secteur', width: '9rem', render: (d) => <span className="text-sm text-slate">{d.sector}</span> },
    { key: 'siren', header: 'SIREN', width: '8.75rem', render: (d) => <span className="text-sm text-slate tabular-nums">{d.siren}</span> },
    { key: 'submittedOn', header: 'Dépôt', width: '6.875rem', render: (d) => <span className="text-sm text-slate">{d.submittedOn}</span> },
  ]

  // Le filtre (Chip actif au-dessus du tableau) dit déjà le statut de toutes
  // les lignes affichées : un badge par ligne serait redondant. "Agréées"
  // n'a donc plus rien à montrer ici ; "Refusées" garde le motif, seule
  // information propre à chaque ligne.
  if (filter === 'pending') {
    columns.push({
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => (
        <div className="flex gap-2">
          <Button variant="primary" size="xs" onClick={() => handlers.onRequestApproval(d.id)}>
            Agréer
          </Button>
          <Button variant="destructive" size="xs" onClick={() => handlers.onRequestRejection(d.id)}>
            Refuser
          </Button>
        </div>
      ),
    })
  } else if (filter === 'rejected') {
    columns.push({
      key: 'rejectionReason',
      header: 'Motif',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => <span className="block truncate text-[0.8125rem] text-slate">{d.rejectionReason}</span>,
    })
  }

  return columns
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
        // max-w borne la contribution de ce bloc au calcul de largeur de la
        // ligne (DataTable rend chaque ligne en w-max) : sans ça, un nom sans
        // espaces suffisamment long forcerait toute la ligne (et les colonnes
        // suivantes) à déborder au lieu de tronquer avec l'ellipse.
        <div className="flex max-w-[20rem] min-w-0 flex-col gap-0.5">
          <span className="truncate text-ink" title={a.name}>
            {a.name}
          </span>
          <span className="truncate text-[0.8125rem] text-slate" title={a.identifier}>
            {a.identifier}
          </span>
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
      render: (a) => (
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
      ),
    },
  ]
}

export function employerAffiliationRequestColumns(
  filter: AffiliationStatus,
  handlers: {
    onApprove: (id: string) => void
    onRequestRejection: (id: string) => void
  },
): Column<EmployerAffiliationRequest>[] {
  const columns: Column<EmployerAffiliationRequest>[] = [
    {
      key: 'employee',
      header: 'Salarié',
      width: '1fr',
      render: (d) => (
        <div className="flex max-w-[20rem] min-w-0 flex-col gap-0.5">
          <span className="truncate text-ink">{d.employeeName}</span>
          <span className="truncate text-[0.8125rem] text-slate">{d.employeeEmail}</span>
        </div>
      ),
    },
    {
      key: 'employer',
      header: 'Employeur',
      width: '11rem',
      render: (d) => <span className="block truncate text-sm text-ink">{d.employerName}</span>,
    },
  ]

  // Même principe que fullApplicationColumns : le filtre actif dit déjà le
  // statut de toutes les lignes, un badge par ligne serait redondant.
  if (filter === 'pending') {
    columns.push({
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => (
        <div className="flex gap-2">
          <Button variant="primary" size="xs" onClick={() => handlers.onApprove(d.id)}>
            Accepter
          </Button>
          <Button variant="destructive" size="xs" onClick={() => handlers.onRequestRejection(d.id)}>
            Refuser
          </Button>
        </div>
      ),
    })
  } else if (filter === 'rejected') {
    columns.push({
      key: 'rejectionReason',
      header: 'Motif',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => <span className="block truncate text-[0.8125rem] text-slate">{d.rejectionReason}</span>,
    })
  }

  return columns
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
          <Button
            variant={state.status === 'done' ? 'tertiary' : 'primary'}
            size="xs"
            disabled={amount <= 0 || state.status === 'loading'}
            onClick={() => onCredit(b)}
          >
            {state.status === 'loading' ? 'Envoi…' : state.status === 'done' ? 'Recréditer' : 'Créditer'}
          </Button>
        )
      },
    },
  ]
}
