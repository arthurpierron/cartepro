import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  id?: string
  helperText?: string
  error?: string
}

export function Input({ label, id, helperText, error, className, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasError = Boolean(error)
  const message = error ?? helperText

  return (
    <div className={['flex flex-col gap-2', className].filter(Boolean).join(' ')}>
      <label
        htmlFor={inputId}
        className={['font-marianne text-sm font-medium uppercase tracking-[0.06em]', hasError ? 'text-danger' : 'text-slate',].join(' ')}
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={hasError || undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          'font-marianne w-full min-h-[48px] bg-white text-[17px] text-ink',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
          'disabled:cursor-not-allowed disabled:border-disabled-text disabled:bg-disabled-bg disabled:text-disabled-text',
          hasError
            ? 'border-2 border-danger px-[15px] py-[12px]'
            : 'border border-slate px-[16px] py-[13px]',
        ].join(' ')}
        {...props}
      />
      {message && (
        <span
          id={messageId}
          role={hasError ? 'alert' : undefined}
          className={['font-spectral text-[15px]', hasError ? 'text-danger' : 'text-slate'].join(' ')}
        >
          {message}
        </span>
      )}
    </div>
  )
}
