import type { AbondementEnCours, AdminView, Beneficiaire, Compte, Dossier, DossierComplet, EmployeurAbondement } from './types'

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
  { nom: 'Boulangerie Vasseur', identifiant: '812 456 789 00021', type: 'Partenaire', cree: '03/03/2026', etat: 'Actif' },
  { nom: 'Solaris SA', identifiant: 'contact@solaris-sa.fr', type: 'Employeur', cree: '15/11/2025', etat: 'Actif' },
  { nom: 'Mme Kacem', identifiant: 'kacem@groupeferney.fr', type: 'Salarié', cree: '22/04/2026', etat: 'Suspendu' },
  { nom: 'Traiteur Bellecour', identifiant: '817 553 221 00014', type: 'Partenaire', cree: '08/02/2026', etat: 'Actif' },
]

export const ABONDEMENTS_EN_COURS: AbondementEnCours[] = [
  { employeur: 'Solaris SA', etat: 'Virement reçu', montant: '42 000 €' },
  { employeur: 'Groupe Ferney', etat: 'En attente de virement', montant: '18 500 €' },
  { employeur: 'Atelier Nord', etat: 'Virement reçu', montant: '9 200 €' },
]

export const EMPLOYEURS: EmployeurAbondement[] = [
  { nom: 'Acme SA', siren: '452 118 034', conventionSignee: '12/03/2026', salariesInscrits: 468 },
  { nom: 'Solaris SA', siren: '389 442 210', conventionSignee: '15/11/2025', salariesInscrits: 340 },
  { nom: 'Groupe Ferney', siren: '512 087 663', conventionSignee: '02/02/2026', salariesInscrits: 148 },
  { nom: 'Atelier Nord', siren: '298 776 541', conventionSignee: '20/06/2026', salariesInscrits: 77 },
  { nom: 'Cantine Part-Dieu', siren: '441 209 887', conventionSignee: '09/04/2026', salariesInscrits: 52 },
  { nom: 'Boulangerie Vasseur', siren: '812 456 789', conventionSignee: '03/03/2026', salariesInscrits: 12 },
]

export const CONTRATS_EXCLUS_SI_FILTRE = 46

export const AMOUNT_TIERS = [80, 120, 150]

export const BENEFICIAIRES: Beneficiaire[] = [
  { nom: 'Salomé Reyes', matricule: 'A-04412', solde: 187.4 },
  { nom: 'Malik Karam', matricule: 'A-04418', solde: 12 },
  { nom: 'Lucie Ferrand', matricule: 'A-04431', solde: 0 },
  { nom: 'Youssef Bahri', matricule: 'A-04447', solde: 64.8 },
]

export const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'tdb', label: 'Tableau de bord' },
  { key: 'demandes', label: "Demandes d'agrément · 27" },
  { key: 'comptes', label: 'Gestion des comptes' },
  { key: 'abondements', label: 'Abondements employeurs' },
]
