import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'
import type { IScannerControls } from '@zxing/browser'
import { Button } from './button'

export interface QrScannerProps {
  open: boolean
  onDetected: (text: string) => void
  onClose: () => void
}

export function QrScanner({ open, onDetected, onClose }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)
  const onDetectedRef = useRef(onDetected)
  useEffect(() => {
    onDetectedRef.current = onDetected
  })

  useEffect(() => {
    if (!open || !videoRef.current) return

    let cancelled = false
    let controls: IScannerControls | undefined
    setError(null)

    const reader = new BrowserQRCodeReader()
    reader
      .decodeFromConstraints({ video: { facingMode: 'environment' } }, videoRef.current, (result) => {
        if (!result) return
        controls?.stop()
        onDetectedRef.current(result.getText())
      })
      .then((c) => {
        if (cancelled) c.stop()
        else controls = c
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const name = err instanceof Error ? err.name : ''
        if (name === 'NotAllowedError') {
          setError("Accès à la caméra refusé. Autorisez la caméra dans les paramètres du navigateur, ou saisissez le code manuellement.")
        } else if (name === 'NotFoundError') {
          setError('Aucune caméra détectée sur cet appareil.')
        } else {
          setError("Impossible d'accéder à la caméra.")
        }
      })

    return () => {
      cancelled = true
      controls?.stop()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scanner le QR code du salarié"
        className="flex w-full max-w-md flex-col gap-4 border border-line bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="font-sans text-xl font-bold text-blue-deep">Scanner le QR code</span>

        {error ? (
          <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{error}</div>
        ) : (
          <>
            <div className="relative aspect-square w-full overflow-hidden border border-line bg-ink">
              <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
              <div className="pointer-events-none absolute inset-8 border-2 border-copper" />
            </div>
            <span className="font-serif text-sm text-slate">
              Cadrez le QR code affiché par le salarié dans la zone de visée.
            </span>
          </>
        )}

        <Button variant="secondary" fullWidth onClick={onClose}>
          Fermer
        </Button>
      </div>
    </div>
  )
}
