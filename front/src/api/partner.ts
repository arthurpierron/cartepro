import { api } from './client'
import type { Agrement, Etablissement, StatutAgrement } from '../pages/partner/types'

/** Ce que `GET /api/v1/partner/me` renvoie (voir back/src/services/partner.service.ts, PartnerMeProfile). */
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

const ETAT_TO_LABEL: Record<PartnerMeApiResponse['agrement']['etat'], StatutAgrement> = {
  approved: 'Agréé',
  pending: 'En attente',
  rejected: 'Refusé',
}

export interface PartnerProfile {
  etablissement: Etablissement
  agrement: Agrement
}

export async function fetchPartnerProfile(): Promise<PartnerProfile> {
  const response = await api.get<PartnerMeApiResponse>('/partner/me')
  const data = response.data
  return {
    etablissement: {
      raisonSociale: data.raisonSociale,
      siren: data.siren,
      adresse: data.adresse,
      secteur: data.secteur ?? '',
      iban: data.iban ?? '',
      courriel: data.courriel,
    },
    agrement: {
      etat: ETAT_TO_LABEL[data.agrement.etat],
      delivreLe: data.agrement.delivreLe,
      renouvellementLe: data.agrement.renouvellementLe,
      referenceDossier: data.agrement.referenceDossier,
    },
  }
}

export interface CashOutResult {
  id: string
  employeeId: string
  balanceCents: number
}

/**
 * Débite réellement le salarié via le jeton de son QR (voir back/transaction.service :
 * chargeEmployeeByQr). Échoue tant que l'agrément du partenaire n'est pas approuvé
 * (partners_status), aucune route ne le permettant encore aujourd'hui.
 */
export async function cashOut(qrToken: string, amountCents: number): Promise<CashOutResult> {
  const response = await api.post<CashOutResult>('/partner/cashout', { qrToken, amountCents })
  return response.data
}
