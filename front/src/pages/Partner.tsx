import { useState } from 'react'
import { SpaceNav } from '../components/spacenav'
import { ETABLISSEMENT, NAV_ITEMS } from './partner/mockData'
import type { PartnerView } from './partner/types'
import { EncaisserView } from './partner/EncaisserView'
import { TableauBordView } from './partner/TableauBordView'
import { MonCompteView } from './partner/MonCompteView'
import { SalariesView } from './partner/SalariesView'
import { CatalogueView } from './partner/CatalogueView'

function Partner() {
  const [view, setView] = useState<PartnerView>('encaisser')

  return (
    <div className="min-h-screen bg-paper">
      <div className="flex flex-col gap-4 bg-white px-6 pt-6">
        <div className="flex flex-col gap-1">
          <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">Espace partenaire</span>
          <span className="font-marianne text-[0.9375rem] text-slate">
            {ETABLISSEMENT.raisonSociale} · {ETABLISSEMENT.siret}
          </span>
        </div>
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as PartnerView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'encaisser' && <EncaisserView />}
        {view === 'tdb' && <TableauBordView />}
        {view === 'compte' && <MonCompteView />}
        {view === 'salaries' && <SalariesView />}
        {view === 'catalogue' && <CatalogueView />}
      </main>
    </div>
  )
}

export default Partner
