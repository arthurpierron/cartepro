import { StateLabel } from '../components/stateLabel'
import type { StateColor } from '../components/stateLabel'
import type { Column } from '../components/datatable'
import { api } from '../api/client'

export type StatutCatalogue = 'Agréé' | 'En attente' | 'Suspendu'

export const STATUT_CATALOGUE_COLOR: Record<StatutCatalogue, StateColor> = {
  Agréé: 'success',
  'En attente': 'warning',
  Suspendu: 'neutral',
}

export interface Employeur {
  nom: string
  siren: string
  conventionSignee: string
  salariesInscrits: number
}

export interface PartenaireCatalogue extends Employeur {
  secteur: string
  commune: string
  etat: StatutCatalogue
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

const API_STATUS_TO_LABEL: Record<CatalogApiItem['etat'], StatutCatalogue> = {
  approved: 'Agréé',
  pending: 'En attente',
  suspended: 'Suspendu',
}
export type CatalogEntry = Pick<PartenaireCatalogue, 'nom' | 'secteur' | 'commune' | 'etat'>

export async function fetchCatalog(): Promise<CatalogEntry[]> {
  const response = await api.get<CatalogApiPage>('/catalog')
  return response.data.data.map((item) => ({
    nom: item.nom,
    secteur: item.secteur ?? 'Non classé',
    commune: item.commune,
    etat: API_STATUS_TO_LABEL[item.etat],
  }))
}

export const CATALOGUE_COLUMNS: Column<CatalogEntry>[] = [
  { key: 'nom', header: 'Partenaire', width: '1fr', render: (p) => <span className="text-ink">{p.nom}</span> },
  { key: 'secteur', header: 'Secteur', width: '12.5rem', render: (p) => <span className="text-sm text-slate">{p.secteur}</span> },
  { key: 'commune', header: 'Commune', width: '9rem', render: (p) => <span className="text-sm text-slate">{p.commune}</span> },
  {
    key: 'etat',
    header: 'État',
    width: '7.5rem',
    render: (p) => (
      <span className="text-sm">
        <StateLabel color={STATUT_CATALOGUE_COLOR[p.etat]}>{p.etat}</StateLabel>
      </span>
    ),
  },
]
