import type { StateColor } from '../../components/stateLabel'
import type { StatutAffiliation } from '../../lib/affiliation'

export type { StatutAffiliation } from '../../lib/affiliation'
export { STATUT_AFFILIATION_COLOR } from '../../lib/affiliation'

export type StatutDossier = 'a_instruire' | 'agreee' | 'refusee'

export const STATUT_DOSSIER_COLOR: Record<StatutDossier, StateColor> = {
  a_instruire: 'warning',
  agreee: 'success',
  refusee: 'danger',
}

export type StatutPieces = 'Complet' | 'Incomplet'

export const STATUT_PIECES_COLOR: Record<StatutPieces, StateColor> = {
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

export const STATUT_COMPTE_COLOR: Record<StatutCompte, StateColor> = {
  Actif: 'success',
  Suspendu: 'neutral',
}

export interface Compte {
  id: string
  nom: string
  identifiant: string
  type: string
  cree: string
  etat: StatutCompte
}

export type StatutAbondement = 'Virement reçu' | 'En attente de virement'

export const STATUT_ABONDEMENT_COLOR: Record<StatutAbondement, StateColor> = {
  'Virement reçu': 'success',
  'En attente de virement': 'warning',
}

export interface AbondementEnCours {
  employeur: string
  etat: StatutAbondement
  montant: string
}

export interface Beneficiaire {
  id: string
  nom: string
  email: string
  employeurId: string
  employeurNom: string
}

export interface DemandeRattachementEmployeur {
  id: string
  employeurNom: string
  salarieNom: string
  salarieEmail: string
  statut: StatutAffiliation
  motifRefus?: string
}

export type AdminView = 'dashboard' | 'applications' | 'accounts' | 'topUps'
