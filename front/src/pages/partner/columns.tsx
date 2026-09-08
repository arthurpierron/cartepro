import { Amount } from '../../components/amount'
import { StateLabel } from '../../components/stateLabel'
import type { Column } from '../../components/datatable'
import { formatEuros, formatNumber } from '../../lib/format'
import { TRANSACTION_STATUS_COLOR } from './types'
import type { Bracket, PartnerTransaction } from './types'

export const TRANSACTION_COLUMNS: Column<PartnerTransaction>[] = [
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
  { key: 'employee', header: 'Salarié', width: '1fr', render: (t) => <span className="text-ink">{t.employee}</span> },
  {
    key: 'amount',
    header: 'Montant',
    width: '11rem',
    align: 'right',
    render: (t) => (
      <Amount className="justify-end">
        <span className="font-medium text-blue-deep tabular-nums">{formatEuros(t.amount)}</span>
      </Amount>
    ),
  },
  {
    key: 'status',
    header: 'État',
    width: '7.5rem',
    render: (t) => (
      <span className="text-sm">
        <StateLabel color={TRANSACTION_STATUS_COLOR[t.status]}>{t.status}</StateLabel>
      </span>
    ),
  },
]

export function bracketColumns(maxAmount: number): Column<Bracket>[] {
  return [
    {
      key: 'period',
      header: 'Période',
      width: '1fr',
      render: (b) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-ink">{b.period}</span>
          {b.amount === maxAmount && <span className="text-[0.8125rem] text-copper">Plus haute</span>}
        </div>
      ),
    },
    {
      key: 'count',
      header: 'Nb',
      width: '4.5rem',
      align: 'right',
      render: (b) => <span className="text-slate tabular-nums">{formatNumber(b.count)}</span>,
    },
    {
      key: 'amount',
      header: 'Montant',
      width: '14rem',
      align: 'right',
      render: (b) => (
        <Amount className="justify-end">
          <span className="font-medium text-blue-deep tabular-nums">{formatEuros(b.amount)}</span>
        </Amount>
      ),
    },
  ]
}
