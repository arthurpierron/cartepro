import { api } from './client'
import { formatDateFr } from '../lib/format'
import { triggerCsvDownload } from '../lib/csv'
import type { AgreementStatus, Establishment, PartnerTransaction } from '../pages/partner/types'

/** What `GET /api/v1/partner/me` returns (see back/src/services/partner.service.ts, PartnerMeProfile). */
interface PartnerMeApiResponse {
  raisonSociale: string
  siren: string
  region: string
  secteur: string
  courriel: string
  etat: 'pending' | 'approved' | 'rejected' | 'archived'
}

const ETAT_TO_AGREEMENT_STATUS: Record<PartnerMeApiResponse['etat'], AgreementStatus> = {
  approved: 'Agréé',
  pending: 'En attente',
  rejected: 'Refusé',
  archived: 'Archivé',
}

export interface PartnerProfile {
  establishment: Establishment
  agreementStatus: AgreementStatus
}

export async function fetchPartnerProfile(): Promise<PartnerProfile> {
  const response = await api.get<PartnerMeApiResponse>('/partner/me')
  const data = response.data
  return {
    establishment: {
      name: data.raisonSociale,
      siren: data.siren,
      region: data.region,
      sector: data.secteur,
      email: data.courriel,
    },
    agreementStatus: ETAT_TO_AGREEMENT_STATUS[data.etat],
  }
}

export interface CashOutResult {
  id: string
  employeeId: string
  balanceCents: number
}

/**
 * Really debits the employee via their QR token (see back/transaction.service:
 * chargeEmployeeByQr). Fails until an admin approves the partner's agreement
 * (POST /admin/partners/:id/approve).
 */
export async function cashOut(qrToken: string, amountCents: number): Promise<CashOutResult> {
  const response = await api.post<CashOutResult>('/partner/cashout', { qrToken, amountCents })
  return response.data
}

interface PartnerTransactionApiItem {
  id: string
  createdAt: string
  employeeName: string
  amountCents: number
}

/** Uniquement des encaissements réussis : rien n'est jamais persisté pour un QR invalide ou un solde insuffisant. */
export async function fetchPartnerTransactions(): Promise<PartnerTransaction[]> {
  const response = await api.get<PartnerTransactionApiItem[]>('/partner/transactions')
  return response.data.map((item) => ({
    reference: item.id,
    date: formatDateFr(new Date(item.createdAt)),
    employee: item.employeeName,
    amount: item.amountCents / 100,
    status: 'Validée',
  }))
}

export async function downloadPartnerTransactionsCsv(filename: string): Promise<void> {
  const response = await api.get<string>('/partner/transactions.csv', { responseType: 'text' })
  triggerCsvDownload(filename, response.data)
}
