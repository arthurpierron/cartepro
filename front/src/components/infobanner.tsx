import type { ReactNode } from 'react'

export type InfoBannerProps = {
  color?: 'info' | 'danger'
  children: ReactNode
}

const COLOR_CLASSES: Record<string, string> = {
  'info': 'border-blue-primary bg-blue-light text-blue-deep',
  'danger': 'border-danger bg-danger-light text-danger',
}

export function InfoBanner({ color, children }: InfoBannerProps) {
  return (
    <div className={`font-spectral border-l-4 ${COLOR_CLASSES[color || 'info']} px-5.5 py-4.5 text-base leading-[1.55]`}>
      {children}
    </div>
  )
}
