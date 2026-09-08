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
import type { Period } from '../pages/partner/types'
import type { StatsBreakdownBucket } from '../lib/statsBreakdown'
import type { Employer, EmployerData } from '../types/employer'

export async function addEmployer(data: EmployerData): Promise<Employer> {
  const response = await api.post<Employer>('/admin/companies', data)
  return response.data
}

interface ApiPage<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

/** Récupère une seule page — la taille de page est fixe côté back (non ajustable par l'appelant). */
async function fetchPage<T>(path: string, params: Record<string, string | number> = {}): Promise<{ items: T[]; total: number }> {
  const response = await api.get<ApiPage<T>>(path, { params })
  return { items: response.data.data, total: response.data.total }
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
  type: 'employee' | 'partner'
  cree: string
  etat: 'active' | 'suspended'
  firstName?: string
  lastName?: string
  email?: string
  companyName?: string
  siren?: string
}

const TYPE_TO_LABEL: Record<AdminUserApiItem['type'], string> = {
  employee: 'Salarié',
  partner: 'Partenaire',
}

const ETAT_TO_ACCOUNT_STATUS: Record<AdminUserApiItem['etat'], AccountStatus> = {
  active: 'Actif',
  suspended: 'Suspendu',
}

export async function fetchAccounts(page: number): Promise<{ accounts: Account[]; total: number }> {
  const { items, total } = await fetchPage<AdminUserApiItem>('/admin/users', { page })
  return {
    accounts: items.map((item) => ({
      id: item.id,
      name: item.type === 'employee' ? `${item.firstName} ${item.lastName}` : item.companyName!,
      identifier: item.type === 'employee' ? item.email! : formatSiren(item.siren!),
      type: TYPE_TO_LABEL[item.type],
      createdAt: formatDateFr(new Date(item.cree)),
      status: ETAT_TO_ACCOUNT_STATUS[item.etat],
    })),
    total,
  }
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

export async function fetchEmployeeAffiliations(
  status: AffiliationStatus,
  page: number,
): Promise<{ requests: EmployerAffiliationRequest[]; total: number }> {
  const { items, total } = await fetchPage<EmployeeApiItem>('/admin/employees', { status, page })
  return {
    requests: items.map((item) => ({
      id: item.id,
      employerName: item.companyName,
      employeeName: `${item.firstName} ${item.lastName}`,
      employeeEmail: item.email,
      status: STATUS_TO_AFFILIATION_STATUS[item.status],
    })),
    total,
  }
}

export async function approveEmployeeAffiliation(id: string): Promise<void> {
  await api.post(`/admin/employees/${id}/approve`)
}

export async function rejectEmployeeAffiliation(id: string, reason: string): Promise<void> {
  await api.post(`/admin/employees/${id}/reject`, { motif: reason })
}

interface CompanyEmployeeApiItem {
  id: string
  firstName: string
  lastName: string
  email: string
}

/**
 * Salariés d'un employeur donné, tout statut confondu (pas seulement
 * approuvés) — pour l'écran d'abondement. Créditer un salarié non approuvé
 * échoue côté back (422), affiché comme erreur sur sa ligne.
 */
export async function fetchCompanyEmployees(
  companyId: string,
  page: number,
): Promise<{ beneficiaries: Beneficiary[]; total: number }> {
  const { items, total } = await fetchPage<CompanyEmployeeApiItem>(`/admin/companies/${companyId}/employees`, { page })
  return {
    beneficiaries: items.map((item) => ({
      id: item.id,
      name: `${item.firstName} ${item.lastName}`,
      email: item.email,
    })),
    total,
  }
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
  rejectionReason?: string
}

export async function fetchPartnerApplications(status: ApplicationStatus): Promise<FullApplication[]> {
  const response = await api.get<PartnerApplicationApiItem[]>('/admin/partners', { params: { status } })
  return response.data.map((item) => ({
    id: item.id,
    name: item.companyName,
    email: item.email,
    sector: item.category,
    siren: formatSiren(item.siren),
    socialPurpose: item.socialPurpose,
    submittedOn: formatDateFr(new Date(item.createdAt)),
    status: item.status,
    rejectionReason: item.rejectionReason,
  }))
}

/** Décision motivée obligatoire des deux côtés : pas de validation en un clic (cf. back/src/services/admin.service.ts). */
export async function approvePartnerApplication(id: string, reason: string): Promise<void> {
  await api.post(`/admin/partners/${id}/approve`, { motif: reason })
}

export async function rejectPartnerApplication(id: string, reason: string): Promise<void> {
  await api.post(`/admin/partners/${id}/reject`, { motif: reason })
}

/** What `GET /api/v1/admin/stats` returns (see back/transaction.service: getAdminTransactionStats,
 * merged with admin.service: getNetworkCounts). partnersTotal/employeesTotal ne sont jamais filtrés
 * par période — cf. commentaire de getNetworkCounts côté back. */
export interface AdminStats {
  periode: Period
  from: string
  to: string
  creditsGivenCents: number
  creditsConsumedCents: number
  partnersTotal: number
  employeesTotal: number
  breakdown: StatsBreakdownBucket[]
}

export async function fetchAdminStats(periode: Period): Promise<AdminStats> {
  const response = await api.get<AdminStats>('/admin/stats', { params: { periode } })
  return response.data
}
