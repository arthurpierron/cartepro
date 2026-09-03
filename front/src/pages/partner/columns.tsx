import { Amount } from '../../components/amount'
import { EtatLabel } from '../../components/etatlabel'
import type { Column } from '../../components/datatable'
import { formatEuros, formatNombre } from '../../lib/format'
import { STATUT_CATALOGUE_COLOR, STATUT_TRANSACTION_COLOR } from './types'
import type { PartenaireCatalogue, Tranche, Transaction } from './types'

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
        <EtatLabel color={STATUT_TRANSACTION_COLOR[t.etat]}>{t.etat}</EtatLabel>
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

export const CATALOGUE_COLUMNS: Column<PartenaireCatalogue>[] = [
  { key: 'nom', header: 'Partenaire', width: '1fr', render: (p) => <span className="text-ink">{p.nom}</span> },
  { key: 'secteur', header: 'Secteur', width: '12.5rem', render: (p) => <span className="text-sm text-slate">{p.secteur}</span> },
  { key: 'commune', header: 'Commune', width: '9rem', render: (p) => <span className="text-sm text-slate">{p.commune}</span> },
  {
    key: 'etat',
    header: 'État',
    width: '7.5rem',
    render: (p) => (
      <span className="text-sm">
        <EtatLabel color={STATUT_CATALOGUE_COLOR[p.etat]}>{p.etat}</EtatLabel>
      </span>
    ),
  },
]
