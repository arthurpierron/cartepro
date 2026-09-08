import type { StateColor } from '../../components/stateLabel'

export type EmployeeView = 'dashboard' | 'pay' | 'history' | 'partners'

/**
 * Une transaction réelle est déjà actée en base au moment où elle apparaît
 * (voir back/src/services/transaction.service.ts) : il n'existe pas d'état
 * "en attente" côté salarié, seulement validée ou refusée.
 */
export type StatutTransactionEmploye = 'Validée' | 'Refusée'

export const STATUT_TRANSACTION_EMPLOYE_COLOR: Record<StatutTransactionEmploye, StateColor> = {
  Validée: 'success',
  Refusée: 'danger',
}

export interface TransactionEmploye {
  reference: string
  date: string
  partenaire: string
  montant: number
  /** Montant brut en centimes tel que renvoyé par l'API, conservé pour un usage futur. */
  amountCents: number
  /** credit = abondement/retour d'argent (+), debit = paiement chez un partenaire (−). */
  type: 'credit' | 'debit'
  etat: StatutTransactionEmploye
  /** Motif affiché sous l'état pour une transaction refusée, ex. « Solde insuffisant ». */
  motif?: string
}

/** Réponse de `POST /api/v1/employees/me/qr-code` — voir back/src/services/qr.service.ts. */
export interface QrPaiement {
  token: string
  jti: string
  expiresIn: number
  qrImage: string
}
