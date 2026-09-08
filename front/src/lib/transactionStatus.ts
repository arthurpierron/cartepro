import type { StateColor } from '../components/stateLabel'

/**
 * Registre de l'espace partenaire (transactions reçues), encore simulé : le
 * flux d'encaissement mock a un vrai palier "en attente de confirmation par
 * le salarié". Le salarié a son propre registre, sans cet état, une fois
 * branché sur les transactions réelles (voir pages/employee/types.ts).
 */
export type StatutTransaction = 'Validée' | 'En attente' | 'Refusée'

export const STATUT_TRANSACTION_COLOR: Record<StatutTransaction, StateColor> = {
  Validée: 'success',
  'En attente': 'warning',
  Refusée: 'danger',
}
