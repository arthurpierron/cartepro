import type { EtatColor } from '../../components/etatlabel'

export type PartnerView = 'encaisser' | 'tdb' | 'compte' | 'catalogue'

export type StatutTransaction = 'Validée' | 'En attente' | 'Refusée'

export const STATUT_TRANSACTION_COLOR: Record<StatutTransaction, EtatColor> = {
  Validée: 'success',
  'En attente': 'warning',
  Refusée: 'danger',
}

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
  siret: string
  adresse: string
  secteur: string
  iban: string
  courriel: string
}

export interface UtilisateurHabilite {
  id: string
  nom: string
  role: string
}

export type StatutCatalogue = 'Agréé' | 'En attente' | 'Suspendu'

export const STATUT_CATALOGUE_COLOR: Record<StatutCatalogue, EtatColor> = {
  Agréé: 'success',
  'En attente': 'warning',
  Suspendu: 'neutral',
}

export interface PartenaireCatalogue {
  nom: string
  secteur: string
  commune: string
  etat: StatutCatalogue
}
