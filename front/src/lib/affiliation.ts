import type { StateColor } from '../components/stateLabel'

export type AffiliationStatus = 'pending' | 'approved' | 'rejected'

export const AFFILIATION_STATUS_COLOR: Record<AffiliationStatus, StateColor> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
}
