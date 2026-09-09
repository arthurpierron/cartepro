import type { Column } from '../components/datatable'
import { api } from '../api/client'

export interface CatalogEntry {
  name: string
  sector: string
  region: string
}

interface CatalogApiItem {
  nom: string
  secteur: string
  region: string
}

interface CatalogApiPage {
  data: CatalogApiItem[]
  total: number
  page: number
  limit: number
}

export interface CatalogFilters {
  sector?: string
  q?: string
}

/**
 * Le back filtre et pagine déjà (une page = 10, fixe) : on ne demande que la
 * page courante. Le catalogue ne renvoie que des partenaires agréés/actifs
 * (cf. back/catalog.service), pas de colonne état ici : elle serait toujours
 * la même valeur.
 */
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
      sector: item.secteur,
      region: item.region,
    })),
    total: response.data.total,
  }
}

export const CATALOG_COLUMNS: Column<CatalogEntry>[] = [
  { key: 'name', header: 'Partenaire', width: '1fr', render: (p) => <span className="text-ink">{p.name}</span> },
  { key: 'sector', header: 'Secteur', width: '12.5rem', render: (p) => <span className="text-sm text-slate">{p.sector}</span> },
  { key: 'region', header: 'Région', width: '9rem', render: (p) => <span className="text-sm text-slate">{p.region}</span> },
]
