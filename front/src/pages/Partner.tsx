import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import type { PartnerView } from './partner/types'
import { EncaisserView } from './partner/EncaisserView'
import { TableauBordView } from './partner/TableauBordView'
import { Account } from './partner/Account'
import { Partners } from './employee/Partners'

const NAV_ITEMS: { key: PartnerView; label: string }[] = [
  { key: 'cashIn', label: 'Encaisser' },
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'account', label: 'Mon compte' },
  { key: 'partners', label: 'Catalogue du réseau' },
]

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
        {view === 'partners' && <Partners />}
      </main>
    </div>
  )
}

export default Partner
