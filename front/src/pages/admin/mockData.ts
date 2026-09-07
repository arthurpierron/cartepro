import type { Employeur } from '../../lib/catalog'
import type {
  AbondementEnCours,
  AdminView,
  Beneficiaire,
  Compte,
  DemandeRattachementEmployeur,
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

export const COMPTES: Compte[] = [
  { nom: 'M. Bertaud', identifiant: 'm.bertaud@solaris-sa.fr', type: 'Salarié', cree: '12/01/2026', etat: 'Actif' },
  { nom: 'KostumParty', identifiant: '521 887 034 00012', type: 'Partenaire', cree: '03/03/2026', etat: 'Actif' },
  { nom: 'Solaris SA', identifiant: 'contact@solaris-sa.fr', type: 'Employeur', cree: '15/11/2025', etat: 'Actif' },
  { nom: 'Mme Kacem', identifiant: 'kacem@groupeferney.fr', type: 'Salarié', cree: '22/04/2026', etat: 'Suspendu' },
  { nom: 'Chapelier Fontaine', identifiant: '451 227 903 00012', type: 'Partenaire', cree: '08/02/2026', etat: 'Actif' },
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

/**
 * Un employeur hors réseau n'a pas d'espace où se prononcer lui-même sur un
 * rattachement (à l'inverse d'un partenaire, voir partner/mockData.ts
 * DEMANDES_AFFILIATION) : c'est donc l'admin qui accepte ou refuse ici, dans
 * Gestion des comptes.
 */
export const DEMANDES_RATTACHEMENT_EMPLOYEUR: DemandeRattachementEmployeur[] = [
  {
    id: 'emp-aff-1',
    employeurSiren: '389 442 210',
    employeurNom: 'Solaris SA',
    salarieNom: 'Hugo Meunier',
    salarieEmail: 'hugo.meunier@mail.fr',
    demandeLe: '02/09/2026',
    statut: 'en_attente',
  },
  {
    id: 'emp-aff-2',
    employeurSiren: '512 087 663',
    employeurNom: 'Groupe Ferney',
    salarieNom: 'Aïcha Ben Slama',
    salarieEmail: 'aicha.benslama@mail.fr',
    demandeLe: '01/09/2026',
    statut: 'en_attente',
  },
  {
    id: 'emp-aff-3',
    employeurSiren: '298 776 541',
    employeurNom: 'Atelier Nord',
    salarieNom: 'Thomas Girard',
    salarieEmail: 'thomas.girard@mail.fr',
    demandeLe: '30/08/2026',
    statut: 'acceptee',
  },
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
