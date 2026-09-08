import { StateLabel } from '../components/stateLabel'
import type { StateColor } from '../components/stateLabel'
import type { Column } from '../components/datatable'
import { api } from '../api/client'

export type CatalogStatus = 'Agréé' | 'En attente' | 'Suspendu'

export const CATALOG_STATUS_COLOR: Record<CatalogStatus, StateColor> = {
  Agréé: 'success',
  'En attente': 'warning',
  Suspendu: 'neutral',
}

export interface CatalogEmployer {
  name: string
  siren: string
  agreementSigned: string
  registeredEmployees: number
}

export interface CatalogPartner extends CatalogEmployer {
  sector: string
  city: string
  status: CatalogStatus
}

interface CatalogApiItem {
  nom: string
  secteur: string | null
  commune: string
  etat: 'approved' | 'pending' | 'suspended'
}

interface CatalogApiPage {
  data: CatalogApiItem[]
}

const API_STATUS_TO_LABEL: Record<CatalogApiItem['etat'], CatalogStatus> = {
  approved: 'Agréé',
  pending: 'En attente',
  suspended: 'Suspendu',
}
export type CatalogEntry = Pick<CatalogPartner, 'name' | 'sector' | 'city' | 'status'>

export async function fetchCatalog(): Promise<CatalogEntry[]> {
  const response = await api.get<CatalogApiPage>('/catalog')
  return response.data.data.map((item) => ({
    name: item.nom,
    sector: item.secteur ?? 'Non classé',
    city: item.commune,
    status: API_STATUS_TO_LABEL[item.etat],
  }))
}

export const CATALOG_COLUMNS: Column<CatalogEntry>[] = [
  { key: 'name', header: 'Partenaire', width: '1fr', render: (p) => <span className="text-ink">{p.name}</span> },
  { key: 'sector', header: 'Secteur', width: '12.5rem', render: (p) => <span className="text-sm text-slate">{p.sector}</span> },
  { key: 'city', header: 'Commune', width: '9rem', render: (p) => <span className="text-sm text-slate">{p.city}</span> },
  {
    key: 'status',
    header: 'État',
    width: '7.5rem',
    render: (p) => (
      <span className="text-sm">
        <StateLabel color={CATALOG_STATUS_COLOR[p.status]}>{p.status}</StateLabel>
      </span>
    ),
  },
]
