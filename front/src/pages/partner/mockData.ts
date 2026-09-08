import type { PartnerView, Period } from './types'

export const PERIODS: { key: Period; label: string }[] = [
  { key: 'mois', label: 'Mois' },
  { key: 'trimestre', label: 'Trimestre' },
  { key: 'annee', label: 'Année' },
]

export const NEXT_PAYOUT = { date: '5 sept.', cadence: 'Virement hebdomadaire' }

export const NAV_ITEMS: { key: PartnerView; label: string }[] = [
  { key: 'cashIn', label: 'Encaisser' },
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'account', label: 'Mon compte' },
  { key: 'partners', label: 'Catalogue du réseau' },
]
