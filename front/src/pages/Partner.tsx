import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { ETABLISSEMENT, NAV_ITEMS } from './partner/mockData'
import type { PartnerView } from './partner/types'
import { EncaisserView } from './partner/EncaisserView'
import { TableauBordView } from './partner/TableauBordView'
import { Account } from './partner/Account'
import { SalariesView } from './partner/SalariesView'
import { Partners } from './employee/Partners'

function Partner() {
  const [view, setView] = useState<PartnerView>('cashIn')

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as PartnerView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'cashIn' && <EncaisserView />}
        {view === 'dashboard' && <TableauBordView />}
        {view === 'account' && <Account />}
        {view === 'employees' && <SalariesView />}
        {view === 'partners' && <Partners />}
      </main>
    </div>
  )
}

export default Partner
