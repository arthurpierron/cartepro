import { Amount } from '../../components/amount'
import { Button } from '../../components/button'
import { StateLabel } from '../../components/stateLabel'
import type { Column } from '../../components/datatable'
import { formatEuros, formatNombre } from '../../lib/format'
import { STATUT_AFFILIATION_COLOR, STATUT_TRANSACTION_COLOR } from './types'
import type { DemandeAffiliation, Tranche, Transaction } from './types'

export const TRANSACTION_COLUMNS: Column<Transaction>[] = [
  {
    key: 'date',
    header: 'Date',
    width: '8.125rem',
    render: (t) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink tabular-nums">{t.date}</span>
        <span className="text-[0.8125rem] text-slate tabular-nums">{t.reference}</span>
      </div>
    ),
  },
  { key: 'salarie', header: 'Salarié', width: '1fr', render: (t) => <span className="text-ink">{t.salarie}</span> },
  {
    key: 'montant',
    header: 'Montant',
    width: '11rem',
    align: 'right',
    render: (t) => (
      <Amount className="justify-end">
        <span className="font-medium text-blue-deep tabular-nums">{formatEuros(t.montant)}</span>
      </Amount>
    ),
  },
  {
    key: 'etat',
    header: 'État',
    width: '7.5rem',
    render: (t) => (
      <span className="text-sm">
        <StateLabel color={STATUT_TRANSACTION_COLOR[t.etat]}>{t.etat}</StateLabel>
      </span>
    ),
  },
]

export function trancheColumns(maxMontant: number): Column<Tranche>[] {
  return [
    {
      key: 'periode',
      header: 'Période',
      width: '1fr',
      render: (t) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{t.periode}</span>
          {t.montant === maxMontant && <span className="text-[0.8125rem] text-copper">Plus haute</span>}
        </div>
      ),
    },
    {
      key: 'nb',
      header: 'Nb',
      width: '4.5rem',
      align: 'right',
      render: (t) => <span className="text-slate tabular-nums">{formatNombre(t.nb)}</span>,
    },
    {
      key: 'montant',
      header: 'Montant',
      width: '14rem',
      align: 'right',
      render: (t) => (
        <Amount className="justify-end">
          <span className="font-medium text-blue-deep tabular-nums">{formatEuros(t.montant)}</span>
        </Amount>
      ),
    },
  ]
}

export function affiliationColumns(handlers: {
  onAccepter: (id: string) => void
  onDemanderRefus: (id: string) => void
}): Column<DemandeAffiliation>[] {
  return [
    {
      key: 'nom',
      header: 'Salarié',
      width: '1fr',
      render: (d) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{d.nom}</span>
          <span className="text-[0.8125rem] text-slate">{d.email}</span>
        </div>
      ),
    },
    {
      key: 'demandeLe',
      header: 'Demandé le',
      width: '8.125rem',
      render: (d) => <span className="text-sm text-slate tabular-nums">{d.demandeLe}</span>,
    },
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
