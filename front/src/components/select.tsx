import { useId } from 'react'
import type { SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label?: string
  id?: string
  helperText?: string
  error?: string
  hideLabel?: boolean
  options: SelectOption[]
  placeholder?: string
}

export function Select({
  label,
  id,
  helperText,
  error,
  hideLabel,
  className,
  options,
  placeholder,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const messageId = `${selectId}-message`
  const hasError = Boolean(error)
  const message = error ?? helperText

  return (
    <div className={['flex flex-col gap-2', className].filter(Boolean).join(' ')}>
      {label && (
        <label
          htmlFor={selectId}
          className={[
            'font-sans text-sm font-medium tracking-[0.06em] uppercase',
            hasError ? 'text-danger' : 'text-slate',
            hideLabel && 'sr-only',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={hasError || undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          'font-sans w-full min-h-[3rem] bg-white text-[1.0625rem] text-ink',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
          'disabled:cursor-not-allowed disabled:border-disabled-text disabled:bg-disabled-bg disabled:text-disabled-text',
          hasError
            ? 'border-2 border-danger px-[0.9375rem] py-[0.75rem]'
            : 'border border-slate px-[1rem] py-[0.8125rem]',
        ].join(' ')}
        {...props}
      >
        {placeholder && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {message && (
        <span
          id={messageId}
          role={hasError ? 'alert' : undefined}
          className={['font-serif text-[0.9375rem]', hasError ? 'text-danger' : 'text-slate'].join(' ')}
        >
          {message}
        </span>
      )}
    </div>
  )
}
