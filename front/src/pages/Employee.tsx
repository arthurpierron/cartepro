import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import type { EmployeeView } from './employee/types'
import { Dashboard } from './employee/Dashboard'
import { Pay } from './employee/Pay'
import { History } from './employee/History'
import { Partners } from './employee/Partners'
import { Account } from './employee/Account'

const NAV_ITEMS: { key: EmployeeView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'pay', label: 'Payer' },
  { key: 'history', label: 'Historique' },
  { key: 'partners', label: 'Partenaires' },
  { key: 'account', label: 'Mon compte' },
]

function Employee() {
  const [view, setView] = useState<EmployeeView>('dashboard')

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as EmployeeView)} items={NAV_ITEMS} />
      </div>
      <main className="p-5 md:p-10 lg:px-15">
        {view === 'dashboard' && <Dashboard onPay={() => setView('pay')} />}
        {view === 'pay' && <Pay />}
        {view === 'history' && <History />}
        {view === 'partners' && <Partners />}
        {view === 'account' && <Account />}
      </main>
    </div>
  )
};

export default Employee;
