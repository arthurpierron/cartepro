import type { ReactNode } from 'react'
import { Amount } from '../../components/amount'
import type { EtatColor } from './types'

const ETAT_TEXT_CLASSES: Record<EtatColor, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-slate',
}

export function EtatLabel({ children, color }: { children: ReactNode; color: EtatColor }) {
  return <span className={['font-medium', ETAT_TEXT_CLASSES[color]].join(' ')}>{children}</span>
}

export function KpiCard({
  label,
  value,
  caption,
  valueClassName,
  monetary,
}: {
  label: string
  value: string
  caption: string
  valueClassName?: string
  monetary?: boolean
}) {
  const valueEl = (
    <span className={['font-marianne text-[1.75rem] font-bold tabular-nums', valueClassName ?? 'text-blue-deep'].join(' ')}>
      {value}
    </span>
  )

  return (
    <div className="flex flex-col gap-[0.3125rem] bg-white p-5">
      <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">{label}</span>
      {monetary ? <Amount>{valueEl}</Amount> : valueEl}
      <span className="font-spectral text-sm text-slate">{caption}</span>
    </div>
  )
}

export function ViewHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">{title}</span>
        {subtitle && <span className="font-spectral text-[1.0625rem] text-slate">{subtitle}</span>}
      </div>
      {action}
    </div>
  )
}

export function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="font-spectral border-l-4 border-blue-primary bg-blue-light px-[1.375rem] py-[1.125rem] text-base leading-[1.55] text-blue-deep">
      {children}
    </div>
  )
}
