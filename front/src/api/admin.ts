import { api } from './client'
import { formatDateFr } from '../lib/format'
import type { Beneficiaire, Compte, DemandeRattachementEmployeur, StatutAffiliation, StatutCompte } from '../pages/admin/types'
import type { Employer, EmployerData } from '../types/employer'

export async function addEmployer(data: EmployerData): Promise<Employer> {
  const response = await api.post<Employer>('/admin/companies', data)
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

const ETAT_TO_LABEL: Record<AdminUserApiItem['etat'], StatutCompte> = {
  active: 'Actif',
  suspended: 'Suspendu',
}

export async function fetchAccounts(): Promise<Compte[]> {
  const response = await api.get<AdminUsersApiPage>('/admin/users', { params: { limit: 100 } })
  return response.data.data.map((item) => ({
    id: item.id,
    nom: item.nom,
    identifiant: item.identifiant,
    type: TYPE_TO_LABEL[item.type],
    cree: formatDateFr(new Date(item.cree)),
    etat: ETAT_TO_LABEL[item.etat],
  }))
}

export async function suspendAccount(id: string, motif: string): Promise<void> {
  await api.post(`/admin/users/${id}/suspend`, { motif })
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

const STATUS_TO_STATUT: Record<EmployeeApiItem['status'], StatutAffiliation> = {
  pending: 'en_attente',
  approved: 'acceptee',
  rejected: 'refusee',
}

export async function fetchEmployeeAffiliations(): Promise<DemandeRattachementEmployeur[]> {
  const response = await api.get<EmployeeApiItem[]>('/admin/employees')
  return response.data.map((item) => ({
    id: item.id,
    employeurNom: item.companyName,
    salarieNom: `${item.firstName} ${item.lastName}`,
    salarieEmail: item.email,
    statut: STATUS_TO_STATUT[item.status],
  }))
}

export async function approveEmployeeAffiliation(id: string): Promise<void> {
  await api.post(`/admin/employees/${id}/approve`)
}

export async function rejectEmployeeAffiliation(id: string, motif: string): Promise<void> {
  await api.post(`/admin/employees/${id}/reject`, { motif })
}

/**
 * Salariés déjà rattachés (validés) — sert à cibler un abondement par employeur.
 * Pas de solde ici : aucune route ne le fournit tant que les transactions n'existent pas.
 */
export async function fetchApprovedEmployees(): Promise<Beneficiaire[]> {
  const response = await api.get<EmployeeApiItem[]>('/admin/employees', { params: { status: 'approved' } })
  return response.data.map((item) => ({
    id: item.id,
    nom: `${item.firstName} ${item.lastName}`,
    email: item.email,
    employeurId: item.companyId,
    employeurNom: item.companyName,
  }))
}

/** Crédite réellement le solde d'un salarié (une route = un salarié, pas de crédit groupé). */
export async function creditEmployee(
  employeeId: string,
  amountCents: number,
  motif?: string,
): Promise<{ id: string; balanceCents: number }> {
  const response = await api.post<{ id: string; balanceCents: number }>(`/admin/employees/${employeeId}/credit`, {
    amountCents,
    ...(motif ? { motif } : {}),
  })
  return response.data
}
