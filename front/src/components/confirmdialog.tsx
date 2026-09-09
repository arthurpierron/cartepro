import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Button } from './button'
import type { ButtonVariant } from './button'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: ReactNode
  children?: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel?: () => void
  confirmDisabled?: boolean
  confirmVariant?: ButtonVariant
}

export function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
  confirmDisabled,
  confirmVariant = 'destructive',
}: ConfirmDialogProps) {
  const close = onCancel ?? onConfirm

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-ink/50 p-4"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="flex max-h-[85vh] w-full max-w-md flex-col gap-4 border border-line bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <span id="confirm-dialog-title" className="block truncate font-sans text-xl font-bold text-blue-deep" title={title}>
          {title}
        </span>
        <div className="flex flex-col gap-4 overflow-y-auto">
          {description && <div className="font-serif text-base text-slate">{description}</div>}
          {children}
        </div>
        <div className="flex justify-end gap-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Annuler
            </Button>
          )}
          <Button variant={confirmVariant} onClick={onConfirm} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
