import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive'
export type ButtonSize = 'md' | 'sm' | 'xs'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  children: ReactNode
}

const BASE_CLASSES = [
  'font-marianne font-medium cursor-pointer transition-colors duration-150',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
  'disabled:cursor-not-allowed disabled:border-0 disabled:bg-disabled-bg disabled:text-disabled-text disabled:hover:bg-disabled-bg',
].join(' ')

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[3rem] px-[1.625rem] py-[0.875rem] text-base',
  sm: 'min-h-[2.75rem] px-[1.125rem] py-[0.625rem] text-[0.9375rem]',
  // Actions de ligne dans un tableau (Agréer, Consulter, Suspendre...) : plus compact que "sm".
  xs: 'min-h-[2.75rem] px-[0.875rem] py-[0.625rem] text-sm',
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-0 bg-copper text-white hover:bg-copper-deep',
  secondary: 'border border-blue-primary bg-white text-blue-primary hover:bg-blue-light',
  tertiary: 'border-0 border-b border-blue-primary bg-transparent px-0.5 py-2 text-blue-primary hover:border-copper hover:text-copper',
  destructive: 'border border-danger bg-white text-danger hover:bg-danger-light',
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const sizeClasses = variant === 'tertiary' ? '' : SIZE_CLASSES[size]

  return (
    <button
      type={type}
      className={[BASE_CLASSES, sizeClasses, VARIANT_CLASSES[variant], fullWidth && 'w-full', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
