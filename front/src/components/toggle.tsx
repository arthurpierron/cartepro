import type { ReactNode } from 'react'

export interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  className?: string
}

// Pas de spec dans la charte pour un interrupteur : couleurs reprises du système
// existant (piste bleu institutionnel activée, cuivre au focus) plutôt qu'inventées.
export function Toggle({ checked, onChange, label, className }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={[
        'font-marianne inline-flex cursor-pointer items-center gap-3 border-0 bg-transparent text-left',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className={[
          'relative inline-flex h-[1.5rem] w-[2.75rem] shrink-0 items-center transition-colors duration-150',
          checked ? 'bg-blue-primary' : 'bg-line',
        ].join(' ')}
      >
        <span
          className={[
            'inline-block h-[1.125rem] w-[1.125rem] bg-white transition-transform duration-150',
            checked ? 'translate-x-[1.4375rem]' : 'translate-x-[0.1875rem]',
          ].join(' ')}
        />
      </span>
      <span className="text-[0.9375rem] text-ink">{label}</span>
    </button>
  )
}
