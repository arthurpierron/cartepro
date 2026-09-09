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

export type Period = 'mois' | 'trimestre' | 'annee'

export interface Bracket {
  label: string
  period: string
  count: number
  amount: number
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
