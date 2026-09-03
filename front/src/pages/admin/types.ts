export type EtatColor = 'success' | 'warning' | 'danger' | 'neutral'

export type StatutDossier = 'a_instruire' | 'agreee' | 'refusee'

export const STATUT_DOSSIER_COLOR: Record<StatutDossier, EtatColor> = {
  a_instruire: 'warning',
  agreee: 'success',
  refusee: 'danger',
}

export type StatutPieces = 'Complet' | 'Incomplet'

export const STATUT_PIECES_COLOR: Record<StatutPieces, EtatColor> = {
  Complet: 'success',
  Incomplet: 'warning',
}

export interface Dossier {
  nom: string
  secteur: string
  siret: string
  depot: string
}

export interface DossierComplet extends Dossier {
  pieces: StatutPieces
  statut: StatutDossier
  motifRefus?: string
}

export type StatutCompte = 'Actif' | 'Suspendu'

export const STATUT_COMPTE_COLOR: Record<StatutCompte, EtatColor> = {
  Actif: 'success',
  Suspendu: 'neutral',
}

export interface Compte {
  nom: string
  identifiant: string
  type: string
  cree: string
  etat: StatutCompte
}

export type StatutAbondement = 'Virement reçu' | 'En attente de virement'

export const STATUT_ABONDEMENT_COLOR: Record<StatutAbondement, EtatColor> = {
  'Virement reçu': 'success',
  'En attente de virement': 'warning',
}

export interface AbondementEnCours {
  employeur: string
  etat: StatutAbondement
  montant: string
}

export interface Beneficiaire {
  nom: string
  matricule: string
  solde: number
}

export interface EmployeurAbondement {
  nom: string
  siren: string
  conventionSignee: string
  salariesInscrits: number
}

export type AdminView = 'tdb' | 'demandes' | 'comptes' | 'abondements'
