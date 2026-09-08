import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { NAV_ITEMS } from './employee/mockData'
import type { EmployeeView } from './employee/types'
import { Dashboard } from './employee/Dashboard'
import { Pay } from './employee/Pay'
import { History } from './employee/History'
import { Partners } from './employee/Partners'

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
      </main>
    </div>
  )
};

export default Employee;
