import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { NAV_ITEMS } from './admin/mockData'
import type { AdminView } from './admin/types'
import { DashboardView } from './admin/Dashboard'
import { Applications } from './admin/Applications'
import { ComptesView } from './admin/Accounts'
import { AbondementsView } from './admin/TopUps'

function Admin() {
  const [view, setView] = useState<AdminView>('dashboard')

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as AdminView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'dashboard' && <DashboardView />}
        {view === 'applications' && <Applications />}
        {view === 'accounts' && <ComptesView onConsulter={() => setView('topUps')} />}
        {view === 'topUps' && <AbondementsView />}
      </main>
    </div>
  )
}

export default Admin
