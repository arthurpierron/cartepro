import type {
  AbondementEnCours,
  AdminView,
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

export const AMOUNT_TIERS = [80, 120, 150]

export const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'applications', label: "Demandes de validation" },
  { key: 'accounts', label: 'Gestion des comptes' },
  { key: 'topUps', label: 'Abondements employeurs' },
]
