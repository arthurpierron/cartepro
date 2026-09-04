import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: string
  id?: string
  helperText?: string
  error?: string
}

export function Checkbox({ label, id, helperText, error, className, disabled, ...props }: CheckboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasError = Boolean(error)
  const message = error ?? helperText

  return (
    <div className={['flex flex-col gap-1', className].filter(Boolean).join(' ')}>
      {/* Le label enveloppe la case : toute la ligne devient cliquable, ce qui donne
          une cible d'au moins 44 px de haut même si la case n'en fait que 20 (RGAA). */}
      <label
        htmlFor={inputId}
        className={[
          'flex min-h-[2.75rem] items-center gap-3',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        ].join(' ')}
      >
        <span className="relative flex h-5 w-5 shrink-0">
          <input
            id={inputId}
            type="checkbox"
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={message ? messageId : undefined}
            className={[
              // `appearance-none` retire la case native pour la redessiner aux couleurs de la charte,
              // sans perdre la sémantique ni le pilotage clavier de l'input réel.
              'peer h-full w-full cursor-pointer appearance-none bg-white transition-colors duration-150',
              'checked:border-copper checked:bg-copper',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
              'disabled:cursor-not-allowed disabled:border-disabled-text disabled:bg-disabled-bg',
              'disabled:checked:border-disabled-text disabled:checked:bg-disabled-text',
              hasError ? 'border-2 border-danger' : 'border border-slate',
            ].join(' ')}
            {...props}
          />
          {/* Coche décorative : l'état est déjà porté par l'input, d'où aria-hidden. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="pointer-events-none absolute inset-0 hidden h-full w-full p-[0.1875rem] text-white peer-checked:block"
          >
            <polyline
              points="2.5,8.5 6.5,12 13.5,4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        <span className={['font-marianne text-[1.0625rem]', hasError ? 'text-danger' : 'text-ink'].join(' ')}>
          {label}
        </span>
      </label>

      {message && (
        <span
          id={messageId}
          role={hasError ? 'alert' : undefined}
          className={['font-spectral text-[0.9375rem]', hasError ? 'text-danger' : 'text-slate'].join(' ')}
        >
          {message}
        </span>
      )}
    </div>
  )
}
