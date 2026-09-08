import type { StateColor } from '../components/stateLabel'

/**
 * Partner space registry (received transactions), still simulated: the mock
 * cash-in flow has a real "pending confirmation by the employee" step. The
 * employee has their own registry, without this state, once wired to real
 * transactions (see pages/employee/types.ts).
 */
export type TransactionStatus = 'Validée' | 'En attente' | 'Refusée'

export const TRANSACTION_STATUS_COLOR: Record<TransactionStatus, StateColor> = {
  Validée: 'success',
  'En attente': 'warning',
  Refusée: 'danger',
}
