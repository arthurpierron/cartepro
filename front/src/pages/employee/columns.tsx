import { Amount } from '../../components/amount'
import { StateLabel } from '../../components/stateLabel'
import type { Column } from '../../components/datatable'
import { formatSignedAmount } from '../../lib/format'
import { EMPLOYEE_TRANSACTION_STATUS_COLOR } from './types'
import type { EmployeeTransaction } from './types'

export const HISTORY_COLUMNS: Column<EmployeeTransaction>[] = [
  {
    key: 'partner',
    header: 'Partenaire',
    width: '1fr',
    render: (t) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{t.partner}</span>
        <span className="text-[0.8125rem] text-slate">{t.date}</span>
      </div>
    ),
  },
  {
    key: 'amount',
    header: 'Montant',
    width: '11rem',
    align: 'right',
    render: (t) => (
      <Amount className="justify-end">
        <span className="font-medium text-blue-deep tabular-nums">{formatSignedAmount(t.amount, t.type)}</span>
      </Amount>
    ),
  },
  {
    key: 'status',
    header: 'État',
    width: '10rem',
    cardFullWidth: true,
    render: (t) => (
      <div className="flex flex-col gap-0.5 text-sm">
        <StateLabel color={EMPLOYEE_TRANSACTION_STATUS_COLOR[t.status]}>{t.status}</StateLabel>
        {t.reason && <span className="text-[0.8125rem] text-slate">{t.reason}</span>}
      </div>
    ),
  },
]
