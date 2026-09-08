import { api } from './client'
import { formatDateFr } from '../lib/format'
import type { TransactionEmploye } from '../pages/employee/types'

interface BalanceApiResponse {
  balanceCents: number
}

export async function fetchEmployeeBalance(): Promise<number> {
  const response = await api.get<BalanceApiResponse>('/employees/me/balance')
  return response.data.balanceCents
}

interface EmployeeTransactionApiItem {
  id: string
  type: 'credit' | 'debit'
  amountCents: number
  partnerName: string | null
  createdAt: string
}

interface EmployeeTransactionsApiPage {
  data: EmployeeTransactionApiItem[]
}

/** Une transaction en base a forcément réussi (voir transaction.service.ts) : toujours "Validée". */
export async function fetchEmployeeTransactions(): Promise<TransactionEmploye[]> {
  const response = await api.get<EmployeeTransactionsApiPage>('/employees/me/transactions', {
    params: { limit: 100 },
  })
  return response.data.data.map((item) => ({
    reference: item.id,
    date: formatDateFr(new Date(item.createdAt)),
    partenaire: item.partnerName ?? 'Abondement',
    montant: item.amountCents / 100,
    amountCents: item.amountCents,
    type: item.type,
    etat: 'Validée',
  }))
}
