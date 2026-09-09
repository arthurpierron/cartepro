import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import type { AdminView } from './admin/types'
import { DashboardView } from './admin/Dashboard'
import { Applications } from './admin/Applications'
import { AccountsView } from './admin/Accounts'
import { TopUpsView } from './admin/TopUps'

const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'applications', label: 'Demandes de validation' },
  { key: 'accounts', label: 'Gestion des comptes' },
  { key: 'topUps', label: 'Abondements employeurs' },
]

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
        {view === 'accounts' && <AccountsView />}
        {view === 'topUps' && <TopUpsView />}
      </main>
    </div>
  )
}

export default Admin
