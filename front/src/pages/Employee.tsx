import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { NAV_ITEMS } from './employee/mockData'
import type { EmployeeView } from './employee/types'
import { CarteView } from './employee/CarteView'
import { PayerView } from './employee/PayerView'
import { HistoriqueView } from './employee/HistoriqueView'
import { PartenairesView } from './employee/PartenairesView'

function Employee() {
  const [view, setView] = useState<EmployeeView>('carte')

  return (
    <div className="min-h-screen bg-paper">
      <div className="bg-white px-6">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as EmployeeView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'carte' && <CarteView onPayer={() => setView('payer')} />}
        {view === 'payer' && <PayerView />}
        {view === 'historique' && <HistoriqueView />}
        {view === 'partenaires' && <PartenairesView />}
      </main>
    </div>
  )
}

export default Employee
