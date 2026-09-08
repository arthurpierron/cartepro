import type { EmployeeView } from './types'

export const NAV_ITEMS: { key: EmployeeView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'pay', label: 'Payer' },
  { key: 'history', label: 'Historique' },
  { key: 'partners', label: 'Partenaires' },
]
