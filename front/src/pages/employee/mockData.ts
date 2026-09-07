import type { EmployeeView, TransactionEmploye } from './types'

/**
 * En attendant l'endpoint de solde/historique réel (voir le contrat d'API),
 * ces données reprennent telles quelles celles de la charte graphique (07 —
 * Les trois espaces, Espace salarié).
 */
export const SOLDE = 1240

export const HISTORIQUE: TransactionEmploye[] = [
  { reference: 'TX-0912', date: '28/08', partenaire: 'KostumParty', montant: 12.4, etat: 'Validée' },
  { reference: 'TX-0905', date: '27/08', partenaire: 'Chapelier Fontaine', montant: 34.0, etat: 'Validée' },
  { reference: 'TX-0891', date: '26/08', partenaire: 'Glaces Artisanales Corrèze', montant: 18.5, etat: 'Validée' },
  { reference: 'TX-0870', date: '22/08', partenaire: 'Poney Dream 78', montant: 9.5, etat: 'En attente' },
  {
    reference: 'TX-0844',
    date: '19/08',
    partenaire: 'KostumParty',
    montant: 8.9,
    etat: 'Refusée',
    motif: 'Solde insuffisant',
  },
]

export const NAV_ITEMS: { key: EmployeeView; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'pay', label: 'Payer' },
  { key: 'history', label: 'Historique' },
  { key: 'partners', label: 'Partenaires' },
]
