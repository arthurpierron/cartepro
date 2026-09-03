import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { NAV_ITEMS } from './admin/mockData'
import type { AdminView } from './admin/types'
import { DashboardView } from './admin/DashboardView'
import { DemandesView } from './admin/DemandesView'
import { ComptesView } from './admin/ComptesView'
import { AbondementsView } from './admin/AbondementsView'

function Admin() {
  const [view, setView] = useState<AdminView>('tdb')

  return (
    <div className="min-h-screen bg-paper">
      <div className="bg-white px-6">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as AdminView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'tdb' && <DashboardView onGererAbondements={() => setView('abondements')} />}
        {view === 'demandes' && <DemandesView />}
        {view === 'comptes' && <ComptesView onConsulter={() => setView('abondements')} />}
        {view === 'abondements' && <AbondementsView />}
      </main>
    </div>
  )
}

export default Admin
