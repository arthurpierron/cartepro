import { Amount } from './amount'

export interface KpiCardProps {
  label: string
  value: string
  caption: string
  valueClassName?: string
  /** Ajoute la mention « Simulation » : obligatoire dès qu'une valeur monétaire est affichée. */
  monetary?: boolean
}

export function KpiCard({ label, value, caption, valueClassName, monetary }: KpiCardProps) {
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
