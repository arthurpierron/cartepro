import type { ReactNode } from 'react'

export interface AmountProps {
  children: ReactNode
  className?: string
}

export function Amount({ children, className }: AmountProps) {
  return (
    <span className={['inline-flex flex-wrap items-baseline gap-x-2 gap-y-1', className].filter(Boolean).join(' ')}>
      {children}
      <span className="font-marianne border border-warning px-1.5 py-0.5 text-[0.8125rem] font-bold tracking-[0.05em] text-warning whitespace-nowrap uppercase">
        Simulation
      </span>
    </span>
  )
}
