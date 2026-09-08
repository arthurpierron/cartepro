import type {
  AdminView,
  OngoingTopUp,
} from './types'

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
