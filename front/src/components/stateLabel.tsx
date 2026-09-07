import type { ReactNode } from 'react'

export type StateColor = 'success' | 'warning' | 'danger' | 'neutral'

const STATE_TEXT_CLASSES: Record<StateColor, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-slate',
}

export interface StateLabelProps {
  children: ReactNode
  color: StateColor
  className?: string
}

export function StateLabel({ children, color, className }: StateLabelProps) {
  return (
    <span className={['font-medium', STATE_TEXT_CLASSES[color], className].join(' ')}>
      {children}
    </span>
  )
}
