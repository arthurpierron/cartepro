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
  tabs: 'flex border-b border-line',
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
              'font-marianne cursor-pointer border-0',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
              isBottom
                ? 'min-h-[48px] border-t-[3px] px-1 py-[12px] text-xs'
                : 'min-h-[48px] border-b-[3px] px-[18px] py-[14px] text-[15px]',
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
