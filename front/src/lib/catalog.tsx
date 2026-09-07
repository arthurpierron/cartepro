import { StateLabel } from '../components/stateLabel'
import type { StateColor } from '../components/stateLabel'
import type { Column } from '../components/datatable'
import { api } from '../api/client'

/**
 * Le catalogue du réseau de partenaires référencés : consulté tel quel dans
 * l'espace partenaire (« Catalogue du réseau ») et dans l'espace salarié
 * (« Partenaires ») — c'est le même réseau, pas deux listes distinctes.
 */
export type StatutCatalogue = 'Agréé' | 'En attente' | 'Suspendu'

export const STATUT_CATALOGUE_COLOR: Record<StatutCatalogue, StateColor> = {
  Agréé: 'success',
  'En attente': 'warning',
  Suspendu: 'neutral',
}

/**
 * Un employeur finance des abondements pour ses salariés. Un partenaire agréé
 * en est toujours un (voir PartenaireCatalogue), mais l'inverse n'est pas
 * vrai : une entreprise cliente qui n'accepte aucun paiement (Solaris SA,
 * Acme SA…) reste un employeur à part entière, créé directement dans
 * l'admin — voir admin/AbondementsView.tsx.
 */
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

/**
 * Partenaires de lancement retenus pour le sujet : à ce stade il n'y en a que
 * quatre, tous agréés (sélection directe, hors du circuit d'agrément normal).
 */
export const CATALOGUE: PartenaireCatalogue[] = [
  {
    nom: 'Poney Dream 78',
    secteur: 'Loisirs équestres',
    commune: 'Yvelines (78)',
    etat: 'Agréé',
    siren: '384 552 219',
    conventionSignee: '15/06/2026',
    salariesInscrits: 8,
  },
  {
    nom: 'KostumParty',
    secteur: 'Déguisements et fêtes',
    commune: 'Paris 11ᵉ',
    etat: 'Agréé',
    siren: '521 887 034',
    conventionSignee: '03/03/2026',
    salariesInscrits: 12,
  },
  {
    nom: 'Glaces Artisanales Corrèze',
    secteur: 'Glacier artisanal',
    commune: 'Corrèze',
    etat: 'Agréé',
    siren: '441 209 887',
    conventionSignee: '09/04/2026',
    salariesInscrits: 52,
  },
  {
    nom: 'Chapelier Fontaine',
    secteur: 'Chapellerie',
    commune: 'Toulouse',
    etat: 'Agréé',
    siren: '451 227 903',
    conventionSignee: '08/02/2026',
    salariesInscrits: 6,
  },
]

export const PARTENAIRES_REFERENCES = 12841

/**
 * Ce que `GET /api/v1/catalog` renvoie vraiment pour chaque partenaire (voir
 * back/src/services/catalog.service.ts, CatalogItemDTO). `etat` y est en
 * anglais, contrairement à StatutCatalogue ci-dessus — d'où la conversion
 * dans fetchCatalog().
 */
interface CatalogApiItem {
  nom: string
  secteur: string | null
  commune: string
  etat: 'approved' | 'pending' | 'suspended'
}

/** Le back emballe toujours une liste dans { data, total, page, limit } (pagination). */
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
