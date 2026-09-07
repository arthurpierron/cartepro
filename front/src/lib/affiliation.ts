import type { StateColor } from '../components/stateLabel'

/**
 * Partagé entre l'espace partenaire (rattachement à un partenaire-employeur)
 * et l'admin (rattachement à un employeur hors réseau, sans espace propre
 * pour se prononcer lui-même) : même registre d'états.
 */
export type StatutAffiliation = 'en_attente' | 'acceptee' | 'refusee'

export const STATUT_AFFILIATION_COLOR: Record<StatutAffiliation, StateColor> = {
  en_attente: 'warning',
  acceptee: 'success',
  refusee: 'danger',
}
