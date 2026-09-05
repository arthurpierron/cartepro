import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { NAV_ITEMS } from './admin/mockData'
import type { AdminView } from './admin/types'
import { DashboardView } from './admin/DashboardView'
import { DemandesView } from './admin/DemandesView'
import { ComptesView } from './admin/ComptesView'
import { AbondementsView } from './admin/AbondementsView'
import type { Employeur } from '../lib/catalog'

function Admin() {
  const [view, setView] = useState<AdminView>('tdb')
  // Créé dans Gestion des comptes, utilisé dans Abondements employeurs : partagé ici plutôt
  // que local à une vue, sinon un employeur fraîchement créé serait invisible dans l'autre onglet.
  const [employeursCrees, setEmployeursCrees] = useState<Employeur[]>([])

  return (
    <div className="min-h-screen bg-paper">
      <div className="bg-white px-6">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as AdminView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'tdb' && <DashboardView onGererAbondements={() => setView('abondements')} />}
        {view === 'demandes' && <DemandesView />}
        {view === 'comptes' && (
          <ComptesView
            onConsulter={() => setView('abondements')}
            employeursCrees={employeursCrees}
            onCreerEmployeur={(employeur) => setEmployeursCrees((prev) => [...prev, employeur])}
          />
        )}
        {view === 'abondements' && <AbondementsView employeursCrees={employeursCrees} />}
      </main>
    </div>
  )
}

export default Admin
