import type { ReactNode } from 'react'

/** Les quatre états système de la charte (03 Couleurs). `neutral` sert aux états éteints (suspendu). */
export type EtatColor = 'success' | 'warning' | 'danger' | 'neutral'

const ETAT_TEXT_CLASSES: Record<EtatColor, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-slate',
}

/** RGAA 3.1 : un état n'est jamais signalé par la couleur seule, toujours couleur + libellé. */
export function EtatLabel({ children, color }: { children: ReactNode; color: EtatColor }) {
  return <span className={['font-medium', ETAT_TEXT_CLASSES[color]].join(' ')}>{children}</span>
}
