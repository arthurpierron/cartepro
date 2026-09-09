import { api } from './client'
import { formatDateFr } from '../lib/format'
import { triggerCsvDownload } from '../lib/csv'
import type { StatsBreakdownBucket } from '../lib/statsBreakdown'
import type { AgreementStatus, Establishment, Period, PartnerTransaction, TransactionStatus } from '../pages/partner/types'

/** What `GET /api/v1/partner/me` returns (see back/src/services/partner.service.ts, PartnerMeProfile).
 * companyName (raison sociale) existe côté back mais n'est pas affiché ici (pas de besoin identifié
 * pour cette app) — l'écran affiche l'objet social (socialPurpose) sous "Objet social", cf.
 * mapPartnerProfile. */
interface PartnerMeApiResponse {
  companyName: string
  socialPurpose: string
  siren: string
  location: string
  category: string
  email: string
  status: 'pending' | 'approved' | 'rejected' | 'archived'
}

const STATUS_TO_AGREEMENT_STATUS: Record<PartnerMeApiResponse['status'], AgreementStatus> = {
  approved: 'Agréé',
  pending: 'En attente',
  rejected: 'Refusé',
  archived: 'Archivé',
}

export interface PartnerProfile {
  establishment: Establishment
  agreementStatus: AgreementStatus
}

function mapPartnerProfile(data: PartnerMeApiResponse): PartnerProfile {
  return {
    establishment: {
      name: data.socialPurpose,
      siren: data.siren,
      region: data.location,
      sector: data.category,
      email: data.email,
    },
    agreementStatus: STATUS_TO_AGREEMENT_STATUS[data.status],
  }
}

export async function fetchPartnerProfile(): Promise<PartnerProfile> {
  const response = await api.get<PartnerMeApiResponse>('/partner/me')
  return mapPartnerProfile(response.data)
}

/**
 * Le back autorise le partenaire à modifier email/companyName/companyTag/location/category (tout
 * sauf siren et objet social). Côté front, on n'expose ni companyName (raison sociale, fixe une
 * fois le dossier créé) ni companyTag (enseigne, pas de besoin identifié pour cette app) : seuls
 * région/secteur/email restent modifiables au fil de l'eau.
 */
export interface PartnerProfileUpdate {
  email: string
  location: string
  category: string
}

export async function updatePartnerProfile(updates: PartnerProfileUpdate): Promise<PartnerProfile> {
  const response = await api.patch<PartnerMeApiResponse>('/partner/me', updates)
  return mapPartnerProfile(response.data)
}

export interface CashOutResult {
  id: string
  employeeId: string
  balanceCents: number
}

const MANUAL_CODE_RE = /^\d{8}$/

/**
 * Really debits the employee via son QR token, ou son code de secours à 8
 * chiffres (mode dégradé, cf. back/transaction.service: chargeEmployeeByQr /
 * chargeEmployeeByCode — le back n'accepte que l'un des deux). Fails until
 * an admin approves the partner's agreement (POST /admin/partners/:id/approve).
 */
export async function cashOut(qrTokenOrCode: string, amountCents: number): Promise<CashOutResult> {
  const value = qrTokenOrCode.trim()
  const payload = MANUAL_CODE_RE.test(value) ? { code: value } : { qrToken: value }
  const response = await api.post<CashOutResult>('/partner/cashout', { ...payload, amountCents })
  return response.data
}

interface PartnerTransactionApiItem {
  id: string
  createdAt: string
  employeeName: string | null
  amountCents: number
  etat: 'validated' | 'refused'
}

interface PartnerTransactionsApiPage {
  data: PartnerTransactionApiItem[]
  total: number
  page: number
  limit: number
}

const ETAT_TO_TRANSACTION_STATUS: Record<PartnerTransactionApiItem['etat'], TransactionStatus> = {
  validated: 'Validée',
  refused: 'Refusée',
}

/** Historique du partenaire : encaissements réussis et tentatives refusées (solde insuffisant, etc.). */
export async function fetchPartnerTransactions(page: number): Promise<{ transactions: PartnerTransaction[]; total: number }> {
  const response = await api.get<PartnerTransactionsApiPage>('/partner/transactions', { params: { page } })
  return {
    transactions: response.data.data.map((item) => ({
      reference: item.id,
      date: formatDateFr(new Date(item.createdAt)),
      employee: item.employeeName ?? 'Salarié inconnu',
      amount: item.amountCents / 100,
      status: ETAT_TO_TRANSACTION_STATUS[item.etat],
    })),
    total: response.data.total,
  }
}

export async function downloadPartnerTransactionsCsv(filename: string): Promise<void> {
  const response = await api.get<string>('/partner/transactions.csv', { responseType: 'text' })
  triggerCsvDownload(filename, response.data)
}

/** What `GET /api/v1/partner/stats` returns (see back/transaction.service: getTransactionStats). */
export interface PartnerStats {
  periode: Period
  from: string
  to: string
  totalCents: number
  count: number
  breakdown: StatsBreakdownBucket[]
}

export async function fetchPartnerStats(periode: Period): Promise<PartnerStats> {
  const response = await api.get<PartnerStats>('/partner/stats', { params: { periode } })
  return response.data
}
