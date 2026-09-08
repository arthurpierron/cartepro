import type { StateColor } from '../../components/stateLabel'

export type EmployeeView = 'dashboard' | 'pay' | 'history' | 'partners' | 'account'

export type EmployeeTransactionStatus = 'Validée' | 'Refusée'

export const EMPLOYEE_TRANSACTION_STATUS_COLOR: Record<EmployeeTransactionStatus, StateColor> = {
  Validée: 'success',
  Refusée: 'danger',
}

export interface EmployeeTransaction {
  reference: string
  date: string
  partner: string
  amount: number
  amountCents: number
  type: 'credit' | 'debit'
  status: EmployeeTransactionStatus
  reason?: string
}

export interface QrPayment {
  token: string
  jti: string
  expiresIn: number
  qrImage: string
  code: string
}
