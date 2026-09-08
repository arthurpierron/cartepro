import type {
  AdminView,
  Application,
  FullApplication,
  OngoingTopUp,
} from './types'

export const APPLICATIONS: Application[] = [
  { name: 'Boulangerie Vasseur', sector: 'Alimentation', siret: '812 456 789', submittedOn: '28/08/2026' },
  { name: 'Auto-École Fontaine', sector: 'Formation', siret: '798 213 004', submittedOn: '26/08/2026' },
  { name: 'Pharmacie du Marché', sector: 'Santé', siret: '534 902 117', submittedOn: '22/08/2026' },
]

export const FULL_APPLICATIONS: FullApplication[] = [
  { ...APPLICATIONS[0], documents: 'Complet', status: 'pending' },
  { ...APPLICATIONS[1], documents: 'Incomplet', status: 'pending' },
  { ...APPLICATIONS[2], documents: 'Complet', status: 'pending' },
  { name: 'Garage Lemoine', sector: 'Automobile', siret: '445 021 998', submittedOn: '19/08/2026', documents: 'Incomplet', status: 'pending' },
  { name: 'Cabinet Dentaire Roussel', sector: 'Santé', siret: '221 087 543', submittedOn: '14/08/2026', documents: 'Complet', status: 'pending' },
]

export const ONGOING_TOPUPS: OngoingTopUp[] = [
  { employer: 'Solaris SA', status: 'Virement reçu', amount: '42 000 €' },
  { employer: 'Groupe Ferney', status: 'En attente de virement', amount: '18 500 €' },
  { employer: 'Atelier Nord', status: 'Virement reçu', amount: '9 200 €' },
]

export const AMOUNT_TIERS = [80, 120, 150]

export const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'applications', label: "Demandes de validation" },
  { key: 'accounts', label: 'Gestion des comptes' },
  { key: 'topUps', label: 'Abondements employeurs' },
]
