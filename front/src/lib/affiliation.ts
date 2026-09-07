import type { StateColor } from '../components/stateLabel'

export type StatutAffiliation = 'en_attente' | 'acceptee' | 'refusee'

export const STATUT_AFFILIATION_COLOR: Record<StatutAffiliation, StateColor> = {
  en_attente: 'warning',
  acceptee: 'success',
  refusee: 'danger',
}
