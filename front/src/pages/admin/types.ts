import type { StateColor } from '../../components/stateLabel'
import type { AffiliationStatus } from '../../lib/affiliation'

export type { AffiliationStatus } from '../../lib/affiliation'
export { AFFILIATION_STATUS_COLOR } from '../../lib/affiliation'

export type ApplicationStatus = 'pending' | 'approved' | 'rejected'

export const APPLICATION_STATUS_COLOR: Record<ApplicationStatus, StateColor> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
}

export type DocumentsStatus = 'Complet' | 'Incomplet'

export const DOCUMENTS_STATUS_COLOR: Record<DocumentsStatus, StateColor> = {
  Complet: 'success',
  Incomplet: 'warning',
}

export interface Application {
  name: string
  sector: string
  siret: string
  submittedOn: string
}

export interface FullApplication extends Application {
  documents: DocumentsStatus
  status: ApplicationStatus
  rejectionReason?: string
}

export type AccountStatus = 'Actif' | 'Suspendu'

export const ACCOUNT_STATUS_COLOR: Record<AccountStatus, StateColor> = {
  Actif: 'success',
  Suspendu: 'neutral',
}

export interface Account {
  id: string
  name: string
  identifier: string
  type: string
  createdAt: string
  status: AccountStatus
}

export type TopUpStatus = 'Virement reçu' | 'En attente de virement'

export const TOPUP_STATUS_COLOR: Record<TopUpStatus, StateColor> = {
  'Virement reçu': 'success',
  'En attente de virement': 'warning',
}

export interface OngoingTopUp {
  employer: string
  status: TopUpStatus
  amount: string
}

export interface Beneficiary {
  id: string
  name: string
  email: string
  employerId: string
  employerName: string
}

export interface EmployerAffiliationRequest {
  id: string
  employerName: string
  employeeName: string
  employeeEmail: string
  status: AffiliationStatus
  rejectionReason?: string
}

export type AdminView = 'dashboard' | 'applications' | 'accounts' | 'topUps'
