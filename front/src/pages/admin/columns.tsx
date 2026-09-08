import { Button } from '../../components/button'
import { Amount } from '../../components/amount'
import type { Column } from '../../components/datatable'
import { StateLabel } from '../../components/stateLabel'
import { formatEuros } from '../../lib/format'
import { STATUT_AFFILIATION_COLOR, STATUT_COMPTE_COLOR, STATUT_DOSSIER_COLOR, STATUT_PIECES_COLOR } from './types'
import type { Beneficiaire, Compte, DemandeRattachementEmployeur, Dossier, DossierComplet } from './types'

export const DOSSIER_COLUMNS: Column<Dossier>[] = [
  {
    key: 'nom',
    header: 'Demandeur',
    width: '1fr',
    render: (d) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{d.nom}</span>
        <span className="text-[0.8125rem] text-slate">{d.secteur}</span>
      </div>
    ),
  },
  { key: 'siret', header: 'SIRET', width: '8.75rem', render: (d) => <span className="text-sm text-slate tabular-nums">{d.siret}</span> },
  { key: 'depot', header: 'Dépôt', width: '6.875rem', render: (d) => <span className="text-sm text-slate">{d.depot}</span> },
]

export function dossierCompletColumns(handlers: {
  onAgreer: (siret: string) => void
  onDemanderRefus: (siret: string) => void
}): Column<DossierComplet>[] {
  return [
    ...DOSSIER_COLUMNS,
    {
      key: 'pieces',
      header: 'Pièces',
      width: '7.5rem',
      render: (d) => (
        <span className="text-sm">
          <StateLabel color={STATUT_PIECES_COLOR[d.pieces]}>{d.pieces}</StateLabel>
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => {
        if (d.statut === 'agreee') {
          return (
            <span className="text-sm">
              <StateLabel color={STATUT_DOSSIER_COLOR.agreee}>Agréé</StateLabel>
            </span>
          )
        }
        if (d.statut === 'refusee') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <StateLabel color={STATUT_DOSSIER_COLOR.refusee}>Refusé</StateLabel>
              </span>
              {d.motifRefus && <span className="text-[0.8125rem] text-slate">{d.motifRefus}</span>}
            </div>
          )
        }
        return (
          <div className="flex gap-2">
            <Button variant="primary" size="xs" onClick={() => handlers.onAgreer(d.siret)}>
              Agréer
            </Button>
            <Button variant="destructive" size="xs" onClick={() => handlers.onDemanderRefus(d.siret)}>
              Refuser
            </Button>
          </div>
        )
      },
    },
  ]
}

export function compteColumns(handlers: {
  onConsulter: (compte: Compte) => void
  onDemanderSuspension: (id: string) => void
  onReactiver: (id: string) => void
}): Column<Compte>[] {
  return [
    {
      key: 'nom',
      header: 'Compte',
      width: '1fr',
      render: (c) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{c.nom}</span>
          <span className="text-[0.8125rem] text-slate">{c.identifiant}</span>
        </div>
      ),
    },
    { key: 'type', header: 'Type', width: '8.75rem', render: (c) => <span className="text-sm text-slate">{c.type}</span> },
    { key: 'cree', header: 'Créé le', width: '8.125rem', render: (c) => <span className="text-sm text-slate tabular-nums">{c.cree}</span> },
    {
      key: 'etat',
      header: 'État',
      width: '6.875rem',
      render: (c) => (
        <span className="text-sm">
          <StateLabel color={STATUT_COMPTE_COLOR[c.etat]}>{c.etat}</StateLabel>
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '13.125rem',
      cardFullWidth: true,
      render: (c) => (
        <div className="flex gap-2">
          <Button variant="secondary" size="xs" onClick={() => handlers.onConsulter(c)}>
            Consulter
          </Button>
          {c.etat === 'Suspendu' ? (
            <Button variant="secondary" size="xs" onClick={() => handlers.onReactiver(c.id)}>
              Réactiver
            </Button>
          ) : (
            <Button variant="destructive" size="xs" onClick={() => handlers.onDemanderSuspension(c.id)}>
              Suspendre
            </Button>
          )}
        </div>
      ),
    },
  ]
}

export function rattachementEmployeurColumns(handlers: {
  onAccepter: (id: string) => void
  onDemanderRefus: (id: string) => void
}): Column<DemandeRattachementEmployeur>[] {
  return [
    {
      key: 'salarie',
      header: 'Salarié',
      width: '1fr',
      render: (d) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{d.salarieNom}</span>
          <span className="text-[0.8125rem] text-slate">{d.salarieEmail}</span>
        </div>
      ),
    },
    { key: 'employeur', header: 'Employeur', width: '11rem', render: (d) => <span className="text-sm text-ink">{d.employeurNom}</span> },
    {
      key: 'action',
      header: 'Action',
      width: '11.875rem',
      cardFullWidth: true,
      render: (d) => {
        if (d.statut === 'acceptee') {
          return (
            <span className="text-sm">
              <StateLabel color={STATUT_AFFILIATION_COLOR.acceptee}>Acceptée</StateLabel>
            </span>
          )
        }
        if (d.statut === 'refusee') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <StateLabel color={STATUT_AFFILIATION_COLOR.refusee}>Refusée</StateLabel>
              </span>
              {d.motifRefus && <span className="text-[0.8125rem] text-slate">{d.motifRefus}</span>}
            </div>
          )
        }
        return (
          <div className="flex gap-2">
            <Button variant="primary" size="xs" onClick={() => handlers.onAccepter(d.id)}>
              Accepter
            </Button>
            <Button variant="destructive" size="xs" onClick={() => handlers.onDemanderRefus(d.id)}>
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

export function beneficiaireColumns(
  montant: number,
  creditStates: Record<string, CreditState>,
  onCrediter: (beneficiaire: Beneficiaire) => void,
): Column<Beneficiaire>[] {
  return [
    {
      key: 'nom',
      header: 'Salarié',
      width: '1fr',
      render: (b) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{b.nom}</span>
          <span className="text-[0.8125rem] text-slate">{b.email}</span>
        </div>
      ),
    },
    {
      key: 'montant',
      header: 'Montant',
      width: '8.75rem',
      align: 'right',
      render: () => <Amount className="justify-end">{formatEuros(montant)}</Amount>,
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
                <Button variant="tertiary" size="xs" onClick={() => onCrediter(b)}>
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
              <Button variant="destructive" size="xs" onClick={() => onCrediter(b)}>
                Réessayer
              </Button>
            </div>
          )
        }

        return (
          <Button variant="primary" size="xs" disabled={montant <= 0 || state.status === 'loading'} onClick={() => onCrediter(b)}>
            {state.status === 'loading' ? 'Envoi…' : 'Créditer'}
          </Button>
        )
      },
    },
  ]
}
