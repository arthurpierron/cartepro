import { Amount } from '../../components/amount'
import { StateLabel } from '../../components/stateLabel'
import type { Column } from '../../components/datatable'
import { formatMontantSigne } from '../../lib/format'
import { STATUT_TRANSACTION_EMPLOYE_COLOR } from './types'
import type { TransactionEmploye } from './types'

export const HISTORIQUE_COLUMNS: Column<TransactionEmploye>[] = [
  {
    key: 'partenaire',
    header: 'Partenaire',
    width: '1fr',
    render: (t) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{t.partenaire}</span>
        <span className="text-[0.8125rem] text-slate">{t.date}</span>
      </div>
    ),
  },
  {
    key: 'montant',
    header: 'Montant',
    width: '11rem',
    align: 'right',
    render: (t) => (
      <Amount className="justify-end">
        <span className="font-medium text-blue-deep tabular-nums">{formatMontantSigne(t.montant, t.type)}</span>
      </Amount>
    ),
  },
  {
    key: 'etat',
    header: 'État',
    width: '10rem',
    cardFullWidth: true,
    render: (t) => (
      <div className="flex flex-col gap-0.5 text-sm">
        <StateLabel color={STATUT_TRANSACTION_EMPLOYE_COLOR[t.etat]}>{t.etat}</StateLabel>
        {t.motif && <span className="text-[0.8125rem] text-slate">{t.motif}</span>}
      </div>
    ),
  },
]
