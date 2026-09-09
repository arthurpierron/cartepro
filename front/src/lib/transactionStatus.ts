import type { StateColor } from '../components/stateLabel'

export type TransactionStatus = 'Validée' | 'En attente' | 'Refusée'

export const TRANSACTION_STATUS_COLOR: Record<TransactionStatus, StateColor> = {
  Validée: 'success',
  'En attente': 'warning',
  Refusée: 'danger',
}
