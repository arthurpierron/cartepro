import type { StatutTransaction } from '../../lib/transactionStatus'

export type { StatutTransaction } from '../../lib/transactionStatus'
export { STATUT_TRANSACTION_COLOR } from '../../lib/transactionStatus'

export type PartnerView = 'cashIn' | 'dashboard' | 'account' | 'partners'

export interface Transaction {
  reference: string
  date: string
  salarie: string
  montant: number
  etat: StatutTransaction
}

export type Periode = 'mois' | 'trimestre' | 'annee'

export interface Tranche {
  libelle: string
  periode: string
  nb: number
  montant: number
}

export interface StatsPeriode {
  intitule: string
  montantRecu: number
  evolution: string
  transactions: number
  rythme: string
  panierMoyen: number
  verse: number
  reste: number
  granularite: string
  tranches: Tranche[]
}

export interface Etablissement {
  raisonSociale: string
  siren: string
  adresse: string
  secteur: string
  iban: string
  courriel: string
}

export type StatutAgrement = 'Agréé' | 'En attente' | 'Refusé'

export interface Agrement {
  etat: StatutAgrement
  delivreLe: string | null
  renouvellementLe: string | null
  referenceDossier: string | null
}

export interface UtilisateurHabilite {
  id: string
  nom: string
  role: string
}

export type { StatutCatalogue, PartenaireCatalogue } from '../../lib/catalog'
export { STATUT_CATALOGUE_COLOR } from '../../lib/catalog'
