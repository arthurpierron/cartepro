import { api } from './client'
import type { Agreement, AgreementStatus, Establishment } from '../pages/partner/types'

/** What `GET /api/v1/partner/me` returns (see back/src/services/partner.service.ts, PartnerMeProfile). */
interface PartnerMeApiResponse {
  raisonSociale: string
  siren: string
  adresse: string
  secteur: string | null
  iban: string | null
  courriel: string
  agrement: {
    etat: 'pending' | 'approved' | 'rejected'
    delivreLe: string | null
    renouvellementLe: string | null
    referenceDossier: string | null
  }
}

const ETAT_TO_AGREEMENT_STATUS: Record<PartnerMeApiResponse['agrement']['etat'], AgreementStatus> = {
  approved: 'Agréé',
  pending: 'En attente',
  rejected: 'Refusé',
}

export interface PartnerProfile {
  establishment: Establishment
  agreement: Agreement
}

export async function fetchPartnerProfile(): Promise<PartnerProfile> {
  const response = await api.get<PartnerMeApiResponse>('/partner/me')
  const data = response.data
  return {
    establishment: {
      name: data.raisonSociale,
      siren: data.siren,
      address: data.adresse,
      sector: data.secteur ?? '',
      iban: data.iban ?? '',
      email: data.courriel,
    },
    agreement: {
      status: ETAT_TO_AGREEMENT_STATUS[data.agrement.etat],
      issuedOn: data.agrement.delivreLe,
      renewalOn: data.agrement.renouvellementLe,
      fileReference: data.agrement.referenceDossier,
    },
  }
}

export interface CashOutResult {
  id: string
  employeeId: string
  balanceCents: number
}

/**
 * Really debits the employee via their QR token (see back/transaction.service:
 * chargeEmployeeByQr). Fails as long as the partner's agreement isn't approved
 * (partners_status) — no route allows that yet today.
 */
export async function cashOut(qrToken: string, amountCents: number): Promise<CashOutResult> {
  const response = await api.post<CashOutResult>('/partner/cashout', { qrToken, amountCents })
  return response.data
}
