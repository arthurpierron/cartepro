import { api } from './client'
import { formatDateFr, formatSiren } from '../lib/format'
import type {
  Account,
  AccountStatus,
  AffiliationStatus,
  ApplicationStatus,
  Beneficiary,
  EmployerAffiliationRequest,
  FullApplication,
} from '../pages/admin/types'
import type { Employer, EmployerData } from '../types/employer'

export async function addEmployer(data: EmployerData): Promise<Employer> {
  const response = await api.post<Employer>('/admin/companies', data)
  return response.data
}

/**
 * All companies: those created manually by an admin, and those
 * created/reused automatically when a partner registers (a partner is
 * also a potential employer for their own employees).
 */
export async function fetchCompanies(): Promise<Employer[]> {
  const response = await api.get<Employer[]>('/admin/companies')
  return response.data
}

interface AdminUserApiItem {
  id: string
  nom: string
  identifiant: string
  type: 'employee' | 'partner'
  cree: string
  etat: 'active' | 'suspended'
}

interface AdminUsersApiPage {
  data: AdminUserApiItem[]
}

const TYPE_TO_LABEL: Record<AdminUserApiItem['type'], string> = {
  employee: 'Salarié',
  partner: 'Partenaire',
}

const ETAT_TO_ACCOUNT_STATUS: Record<AdminUserApiItem['etat'], AccountStatus> = {
  active: 'Actif',
  suspended: 'Suspendu',
}

export async function fetchAccounts(): Promise<Account[]> {
  const response = await api.get<AdminUsersApiPage>('/admin/users', { params: { limit: 100 } })
  return response.data.data.map((item) => ({
    id: item.id,
    name: item.nom,
    identifier: item.identifiant,
    type: TYPE_TO_LABEL[item.type],
    createdAt: formatDateFr(new Date(item.cree)),
    status: ETAT_TO_ACCOUNT_STATUS[item.etat],
  }))
}

export async function suspendAccount(id: string, reason: string): Promise<void> {
  await api.post(`/admin/users/${id}/suspend`, { motif: reason })
}

export async function reactivateAccount(id: string): Promise<void> {
  await api.post(`/admin/users/${id}/reactivate`)
}

interface EmployeeApiItem {
  id: string
  email: string
  firstName: string
  lastName: string
  status: 'pending' | 'approved' | 'rejected'
  companyId: string
  companyName: string
}

const STATUS_TO_AFFILIATION_STATUS: Record<EmployeeApiItem['status'], AffiliationStatus> = {
  pending: 'pending',
  approved: 'approved',
  rejected: 'rejected',
}

export async function fetchEmployeeAffiliations(): Promise<EmployerAffiliationRequest[]> {
  const response = await api.get<EmployeeApiItem[]>('/admin/employees')
  return response.data.map((item) => ({
    id: item.id,
    employerName: item.companyName,
    employeeName: `${item.firstName} ${item.lastName}`,
    employeeEmail: item.email,
    status: STATUS_TO_AFFILIATION_STATUS[item.status],
  }))
}

export async function approveEmployeeAffiliation(id: string): Promise<void> {
  await api.post(`/admin/employees/${id}/approve`)
}

export async function rejectEmployeeAffiliation(id: string, reason: string): Promise<void> {
  await api.post(`/admin/employees/${id}/reject`, { motif: reason })
}

/** Employees already affiliated (approved) — used to target a top-up by employer. */
export async function fetchApprovedEmployees(): Promise<Beneficiary[]> {
  const response = await api.get<EmployeeApiItem[]>('/admin/employees', { params: { status: 'approved' } })
  return response.data.map((item) => ({
    id: item.id,
    name: `${item.firstName} ${item.lastName}`,
    email: item.email,
    employerId: item.companyId,
    employerName: item.companyName,
  }))
}

export async function fetchEmployeeBalance(employeeId: string): Promise<number> {
  const response = await api.get<{ balanceCents: number }>(`/employees/${employeeId}/balance`)
  return response.data.balanceCents
}

/** Really credits an employee's balance (one route = one employee, no bulk credit). */
export async function creditEmployee(
  employeeId: string,
  amountCents: number,
  reason?: string,
): Promise<{ id: string; balanceCents: number }> {
  const response = await api.post<{ id: string; balanceCents: number }>(`/admin/employees/${employeeId}/credit`, {
    amountCents,
    ...(reason ? { motif: reason } : {}),
  })
  return response.data
}

interface PartnerApplicationApiItem {
  id: string
  email: string
  companyName: string
  siren: string
  socialPurpose: string
  category: string
  createdAt: string
  status: ApplicationStatus
}

export async function fetchPartnerApplications(): Promise<FullApplication[]> {
  const response = await api.get<PartnerApplicationApiItem[]>('/admin/partners')
  return response.data.map((item) => ({
    id: item.id,
    name: item.companyName,
    email: item.email,
    sector: item.category,
    siren: formatSiren(item.siren),
    socialPurpose: item.socialPurpose,
    submittedOn: formatDateFr(new Date(item.createdAt)),
    status: item.status,
  }))
}

/** Décision motivée obligatoire des deux côtés : pas de validation en un clic (cf. back/src/services/admin.service.ts). */
export async function approvePartnerApplication(id: string, reason: string): Promise<void> {
  await api.post(`/admin/partners/${id}/approve`, { motif: reason })
}

export async function rejectPartnerApplication(id: string, reason: string): Promise<void> {
  await api.post(`/admin/partners/${id}/reject`, { motif: reason })
}
