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
  onCancel: () => void
  confirmDisabled?: boolean
  /** `destructive` par défaut : la confirmation sert surtout à couvrir refus et suspensions. */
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
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="flex w-full max-w-[28rem] flex-col gap-4 border border-line bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <span id="confirm-dialog-title" className="font-marianne text-xl font-bold text-blue-deep">
          {title}
        </span>
        {description && <div className="font-spectral text-base text-slate">{description}</div>}
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onCancel}>
            Annuler
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
