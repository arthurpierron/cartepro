import type { ReactNode } from 'react'

export type ChipSize = 'sm' | 'md'

export interface ChipProps {
  active: boolean
  onClick: () => void
  children: ReactNode
  size?: ChipSize
  className?: string
}

const SIZE_CLASSES: Record<ChipSize, string> = {
  sm: 'px-[0.875rem] py-[0.5625rem] text-sm',
  md: 'flex min-h-[3rem] min-w-[6rem] flex-col items-center gap-1 px-[1.5rem] py-[0.625rem] text-base',
}

export function Chip({ active, onClick, children, size = 'sm', className }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'font-marianne cursor-pointer border',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
        SIZE_CLASSES[size],
        active ? 'border-copper bg-copper-light font-medium text-blue-deep' : 'border-line bg-white font-normal text-slate',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  )
}
