import type { StatutAffiliation } from '../../lib/affiliation'
import type { StatutTransaction } from '../../lib/transactionStatus'

export type { StatutTransaction } from '../../lib/transactionStatus'
export { STATUT_TRANSACTION_COLOR } from '../../lib/transactionStatus'

export type PartnerView = 'cashIn' | 'dashboard' | 'account' | 'employees' | 'partners'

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

export type { StatutCatalogue, PartenaireCatalogue } from '../../lib/catalog'
export { STATUT_CATALOGUE_COLOR } from '../../lib/catalog'

export type { StatutAffiliation } from '../../lib/affiliation'
export { STATUT_AFFILIATION_COLOR } from '../../lib/affiliation'

/**
 * Chaque partenaire agréé est aussi un employeur : un salarié saisit le SIREN
 * de l'entreprise qu'il déclare comme employeur, et c'est le partenaire visé
 * qui accepte ou refuse. Un employeur hors réseau (sans espace propre) est
 * traité par l'admin — voir DemandeRattachementEmployeur côté admin/types.ts.
 */
export interface DemandeAffiliation {
  id: string
  nom: string
  email: string
  demandeLe: string
  statut: StatutAffiliation
  motifRefus?: string
}
