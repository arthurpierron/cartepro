import type { TransactionStatus } from '../../lib/transactionStatus'

export type { TransactionStatus } from '../../lib/transactionStatus'
export { TRANSACTION_STATUS_COLOR } from '../../lib/transactionStatus'

export type PartnerView = 'cashIn' | 'dashboard' | 'account' | 'partners'

export interface PartnerTransaction {
  reference: string
  date: string
  employee: string
  amount: number
  status: TransactionStatus
}

export type Period = 'month' | 'quarter' | 'year'

export interface Bracket {
  label: string
  period: string
  count: number
  amount: number
}

export interface PeriodStats {
  title: string
  amountReceived: number
  evolution: string
  transactions: number
  pace: string
  averageBasket: number
  paidOut: number
  remaining: number
  granularity: string
  brackets: Bracket[]
}

export interface Establishment {
  name: string
  siren: string
  address: string
  sector: string
  iban: string
  email: string
}

export type AgreementStatus = 'Agréé' | 'En attente' | 'Refusé'

export interface Agreement {
  status: AgreementStatus
  issuedOn: string | null
  renewalOn: string | null
  fileReference: string | null
}

export type { CatalogStatus, CatalogPartner } from '../../lib/catalog'
export { CATALOG_STATUS_COLOR } from '../../lib/catalog'
