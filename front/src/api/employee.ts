import { api } from './client'
import { formatDateFr } from '../lib/format'
import type { EmployeeTransaction, EmployeeTransactionStatus } from '../pages/employee/types'

interface BalanceApiResponse {
  balanceCents: number
}

export async function fetchEmployeeBalance(): Promise<number> {
  const response = await api.get<BalanceApiResponse>('/employees/me/balance')
  return response.data.balanceCents
}

interface AuthMeApiResponse {
  email: string
  employee?: { firstName: string; lastName: string }
}

export async function fetchEmployeeName(): Promise<string> {
  const response = await api.get<AuthMeApiResponse>('/auth/me')
  const employee = response.data.employee
  return employee ? `${employee.firstName} ${employee.lastName}` : ''
}

export async function fetchEmployeeEmail(): Promise<string> {
  const response = await api.get<AuthMeApiResponse>('/auth/me')
  return response.data.email
}

/** Seul l'email est modifiable par le salarié lui-même (cf.
 * back/employee.controller: updateMe — prénom/nom/entreprise restent du ressort de l'admin). */
export async function updateEmployeeEmail(email: string): Promise<string> {
  const response = await api.patch<AuthMeApiResponse>('/employees/me', { email })
  return response.data.email
}

interface EmployeeTransactionApiItem {
  id: string
  type: 'credit' | 'debit'
  amountCents: number
  partnerName: string | null
  createdAt: string
  etat: 'validated' | 'refused'
}

interface EmployeeTransactionsApiPage {
  data: EmployeeTransactionApiItem[]
  total: number
}

const ETAT_TO_EMPLOYEE_TRANSACTION_STATUS: Record<EmployeeTransactionApiItem['etat'], EmployeeTransactionStatus> = {
  validated: 'Validée',
  refused: 'Refusée',
}

/** Le back pagine déjà (GET /employees/me/transactions, 10 par page) : on ne
 * demande que la page courante, comme partout ailleurs dans l'app. */
export async function fetchEmployeeTransactions(page: number): Promise<{ transactions: EmployeeTransaction[]; total: number }> {
  const response = await api.get<EmployeeTransactionsApiPage>('/employees/me/transactions', {
    params: { page, limit: 10 },
  })
  return {
    transactions: response.data.data.map((item) => ({
      reference: item.id,
      date: formatDateFr(new Date(item.createdAt)),
      partner: item.partnerName ?? 'Abondement',
      amount: item.amountCents / 100,
      amountCents: item.amountCents,
      type: item.type,
      status: ETAT_TO_EMPLOYEE_TRANSACTION_STATUS[item.etat],
    })),
    total: response.data.total,
  }
}
