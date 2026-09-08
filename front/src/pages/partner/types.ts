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
  commercialName: string
  siren: string
  region: string
  sector: string
  email: string
}

export type AgreementStatus = 'Agréé' | 'En attente' | 'Refusé' | 'Archivé'

export type { CatalogEntry, CatalogStatus } from '../../lib/catalog'
export { CATALOG_STATUS_COLOR } from '../../lib/catalog'
