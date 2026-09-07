import { DataTable } from '../../components/datatable'
import { ViewHeader } from '../../components/viewheader'
import { HISTORIQUE_COLUMNS } from './columns'
import { HISTORIQUE } from './mockData'

export function History() {
  return (
    <div className="flex flex-col gap-6">
      <ViewHeader title="Historique" subtitle="Transactions effectuées avec votre Ticket Tout." />
      <DataTable columns={HISTORIQUE_COLUMNS} data={HISTORIQUE} rowKey={(t) => t.reference} />
    </div>
  )
};
