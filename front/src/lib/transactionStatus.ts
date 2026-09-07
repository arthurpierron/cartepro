import type { StateColor } from '../components/stateLabel'

/** Partagé entre l'espace partenaire (transactions reçues) et l'espace salarié (historique) : même registre. */
export type StatutTransaction = 'Validée' | 'En attente' | 'Refusée'

export const STATUT_TRANSACTION_COLOR: Record<StatutTransaction, StateColor> = {
  Validée: 'success',
  'En attente': 'warning',
  Refusée: 'danger',
}
