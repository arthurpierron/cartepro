import { StateLabel } from '../components/stateLabel'
import type { StateColor } from '../components/stateLabel'
import type { Column } from '../components/datatable'
import { api } from '../api/client'

export type CatalogStatus = 'Agréé' | 'En attente' | 'Suspendu' | 'Archivé'

export const CATALOG_STATUS_COLOR: Record<CatalogStatus, StateColor> = {
  Agréé: 'success',
  'En attente': 'warning',
  Suspendu: 'neutral',
  Archivé: 'neutral',
}

export interface CatalogEntry {
  name: string
  enseigne: string | null
  sector: string
  region: string
  status: CatalogStatus
}

interface CatalogApiItem {
  nom: string
  enseigne: string | null
  secteur: string
  region: string
  etat: 'approved' | 'pending' | 'suspended' | 'archived'
}

interface CatalogApiPage {
  data: CatalogApiItem[]
  total: number
  page: number
  limit: number
}

const API_STATUS_TO_LABEL: Record<CatalogApiItem['etat'], CatalogStatus> = {
  approved: 'Agréé',
  pending: 'En attente',
  suspended: 'Suspendu',
  archived: 'Archivé',
}

export interface CatalogFilters {
  sector?: string
  q?: string
}

/** Le back filtre et pagine déjà (une page = 10, fixe) : on ne demande que la page courante. */
export async function fetchCatalog(filters: CatalogFilters, page: number): Promise<{ entries: CatalogEntry[]; total: number }> {
  const response = await api.get<CatalogApiPage>('/catalog', {
    params: {
      page,
      ...(filters.sector ? { secteur: filters.sector } : {}),
      ...(filters.q ? { q: filters.q } : {}),
    },
  })
  return {
    entries: response.data.data.map((item) => ({
      name: item.nom,
      enseigne: item.enseigne,
      sector: item.secteur,
      region: item.region,
      status: API_STATUS_TO_LABEL[item.etat],
    })),
    total: response.data.total,
  }
}

export const CATALOG_COLUMNS: Column<CatalogEntry>[] = [
  {
    key: 'name',
    header: 'Partenaire',
    width: '1fr',
    render: (p) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{p.enseigne || p.name}</span>
        {p.enseigne && <span className="text-[0.8125rem] text-slate">{p.name}</span>}
      </div>
    ),
  },
  { key: 'sector', header: 'Secteur', width: '12.5rem', render: (p) => <span className="text-sm text-slate">{p.sector}</span> },
  { key: 'region', header: 'Région', width: '9rem', render: (p) => <span className="text-sm text-slate">{p.region}</span> },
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
