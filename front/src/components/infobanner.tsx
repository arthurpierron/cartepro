import type { ReactNode } from 'react'

/** Encart d'information : bleu clair + filet bleu institutionnel (charte 03, état « Information »). */
export function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="font-spectral border-l-4 border-blue-primary bg-blue-light px-[1.375rem] py-[1.125rem] text-base leading-[1.55] text-blue-deep">
      {children}
    </div>
  )
}
