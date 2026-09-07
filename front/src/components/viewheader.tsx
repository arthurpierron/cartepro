import type { ReactNode } from 'react'

export interface ViewHeaderProps {
  title: string
  subtitle?: string
  /** Zone d'actions alignée à droite du titre (filtres, recherche, export). */
  action?: ReactNode
}

export function ViewHeader({ title, subtitle, action }: ViewHeaderProps) {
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
