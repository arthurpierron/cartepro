import type { Employeur } from '../../lib/catalog'
import type {
  AbondementEnCours,
  AdminView,
  Beneficiaire,
  Dossier,
  DossierComplet,
} from './types'

export const DOSSIERS: Dossier[] = [
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
]

export const DOSSIERS_COMPLETS: DossierComplet[] = [
  { ...DOSSIERS[0], pieces: 'Complet', statut: 'a_instruire' },
  { ...DOSSIERS[1], pieces: 'Incomplet', statut: 'a_instruire' },
  { ...DOSSIERS[2], pieces: 'Complet', statut: 'a_instruire' },
  { nom: 'Garage Lemoine', secteur: 'Automobile', siret: '445 021 998', depot: '19/08/2026', pieces: 'Incomplet', statut: 'a_instruire' },
  { nom: 'Cabinet Dentaire Roussel', secteur: 'Santé', siret: '221 087 543', depot: '14/08/2026', pieces: 'Complet', statut: 'a_instruire' },
]

export const ABONDEMENTS_EN_COURS: AbondementEnCours[] = [
  { employeur: 'Solaris SA', etat: 'Virement reçu', montant: '42 000 €' },
  { employeur: 'Groupe Ferney', etat: 'En attente de virement', montant: '18 500 €' },
  { employeur: 'Atelier Nord', etat: 'Virement reçu', montant: '9 200 €' },
]

/**
 * Employeurs qui ne sont pas des partenaires référencés : ils financent des
 * abondements mais n'acceptent aucun paiement, donc n'existent pas dans le
 * catalogue (lib/catalog.tsx). Créés depuis l'admin, dans Gestion des
 * comptes — voir ComptesView.
 */
export const EMPLOYEURS_HORS_RESEAU: Employeur[] = [
  { nom: 'Acme SA', siren: '452 118 034', conventionSignee: '12/03/2026', salariesInscrits: 468 },
  { nom: 'Solaris SA', siren: '389 442 210', conventionSignee: '15/11/2025', salariesInscrits: 340 },
  { nom: 'Groupe Ferney', siren: '512 087 663', conventionSignee: '02/02/2026', salariesInscrits: 148 },
  { nom: 'Atelier Nord', siren: '298 776 541', conventionSignee: '20/06/2026', salariesInscrits: 77 },
]

export const AMOUNT_TIERS = [80, 120, 150]

/** Part des contrats d'un employeur qui s'achèvent avant le 01/09 — un taux, pas un compte fixe :
 * un compte fixe (ex. 46) dépassait l'effectif de certains petits employeurs et rendait le nombre
 * de bénéficiaires retenus négatif. */
export const TAUX_CONTRATS_EXCLUS = 0.15

export const BENEFICIAIRES: Beneficiaire[] = [
  { nom: 'Salomé Reyes', matricule: 'A-04412', solde: 187.4 },
  { nom: 'Malik Karam', matricule: 'A-04418', solde: 12 },
  { nom: 'Lucie Ferrand', matricule: 'A-04431', solde: 0 },
  { nom: 'Youssef Bahri', matricule: 'A-04447', solde: 64.8 },
]

export const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'applications', label: "Demandes de validation" },
  { key: 'accounts', label: 'Gestion des comptes' },
  { key: 'topUps', label: 'Abondements employeurs' },
]
