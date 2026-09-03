import type { ReactNode } from 'react'

export interface NavItem {
  key: string
  label: ReactNode
}

export type SpaceNavVariant = 'tabs' | 'bottom'

export interface SpaceNavProps {
  items: NavItem[]
  activeKey: string
  onChange: (key: string) => void
  variant?: SpaceNavVariant
  className?: string
}

const CONTAINER_CLASSES: Record<SpaceNavVariant, string> = {
  tabs: 'flex overflow-x-auto border-b border-line',
  bottom: 'grid grid-cols-4 border-t border-line',
}

export function SpaceNav({ items, activeKey, onChange, variant = 'tabs', className }: SpaceNavProps) {
  const isBottom = variant === 'bottom'

  return (
    <nav className={[CONTAINER_CLASSES[variant], className].filter(Boolean).join(' ')}>
      {items.map((item) => {
        const active = item.key === activeKey
        return (
          <button
            key={item.key}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.key)}
            className={[
              'font-marianne shrink-0 cursor-pointer border-0 whitespace-nowrap',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
              isBottom
                ? 'min-h-[3rem] border-t-[0.1875rem] px-1 py-[0.75rem] text-xs'
                : 'min-h-[3rem] border-b-[0.1875rem] px-[1.125rem] py-[0.875rem] text-[0.9375rem]',
              active
                ? [
                    isBottom ? 'border-t-copper' : 'border-b-copper',
                    'bg-copper-light font-medium text-blue-deep',
                  ].join(' ')
                : [
                    isBottom ? 'border-t-transparent bg-white' : 'border-b-transparent bg-transparent',
                    'font-normal text-slate',
                  ].join(' '),
            ].join(' ')}
          >
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
