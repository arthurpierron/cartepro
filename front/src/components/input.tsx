import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label?: string
  id?: string
  helperText?: string
  error?: string
  hideLabel?: boolean
}

export function Input({ label, id, helperText, error, hideLabel, className, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasError = Boolean(error)
  const message = error ?? helperText

  return (
    <div className={['flex flex-col gap-2', className].filter(Boolean).join(' ')}>
      {label && (
        <label
          htmlFor={inputId}
          className={[
            'font-marianne text-sm font-medium tracking-[0.06em] uppercase',
            hasError ? 'text-danger' : 'text-slate',
            hideLabel && 'sr-only',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {label}
      </label>)}
      <input
        id={inputId}
        aria-invalid={hasError || undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          'font-marianne w-full min-h-[3rem] bg-white text-[1.0625rem] text-ink',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
          'disabled:cursor-not-allowed disabled:border-disabled-text disabled:bg-disabled-bg disabled:text-disabled-text',
          hasError
            ? 'border-2 border-danger px-[0.9375rem] py-[0.75rem]'
            : 'border border-slate px-[1rem] py-[0.8125rem]',
        ].join(' ')}
        {...props}
      />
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
