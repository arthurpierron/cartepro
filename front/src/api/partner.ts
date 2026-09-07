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
