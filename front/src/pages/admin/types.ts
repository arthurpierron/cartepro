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

export interface Application {
  id: string
  name: string
  email: string
  sector: string
  siren: string
  socialPurpose: string
  submittedOn: string
}

export interface FullApplication extends Application {
  status: ApplicationStatus
  rejectionReason?: string
}

export type AccountStatus = 'Actif' | 'Suspendu'

export const ACCOUNT_STATUS_COLOR: Record<AccountStatus, StateColor> = {
  Actif: 'success',
  Suspendu: 'neutral',
}

export type AccountRole = 'employee' | 'partner'

export interface Account {
  id: string
  role: AccountRole
  name: string
  identifier: string
  type: string
  createdAt: string
  status: AccountStatus
}

export interface EmployeeAccountDetail {
  role: 'employee'
  id: string
  email: string
  firstName: string
  lastName: string
  status: ApplicationStatus
  companyId: string
  companyName: string
  companySiren: string
  createdAt: string
}

export interface PartnerAccountDetail {
  role: 'partner'
  id: string
  email: string
  companyName: string
  companyTag: string | null
  companyDescription: string
  location: string
  siren: string
  socialPurpose: string
  category: string
  status: ApplicationStatus
  createdAt: string
}

export type AccountDetail = EmployeeAccountDetail | PartnerAccountDetail

export interface EmployeeAccountUpdate {
  email?: string
  firstName?: string
  lastName?: string
  employerId?: string
}

export interface PartnerAccountUpdate {
  email?: string
  companyName?: string
  companyTag?: string
  companyDescription?: string
  location?: string
  category?: string
  siren?: string
  socialPurpose?: string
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
