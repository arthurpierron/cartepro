import type { StatutTransaction } from '../../lib/transactionStatus'

export type EmployeeView = 'carte' | 'payer' | 'historique' | 'partenaires'

export interface TransactionEmploye {
  reference: string
  date: string
  partenaire: string
  montant: number
  etat: StatutTransaction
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
