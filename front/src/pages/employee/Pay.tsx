import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/button'
import { api, ApiError } from '../../api/client'
import type { QrPayment } from './types'

type QrState = { state: 'loading' } | { state: 'ready'; qr: QrPayment; expiresAt: number } | { state: 'error'; message: string }

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401)
      return 'Vous devez être connecté pour générer un code de paiement.'
    if (err.status === 403)
        return 'La génération de code est réservée aux comptes salariés.'
  }
  return 'Le code n’a pas pu être généré. Vérifiez votre connexion et réessayez.'
}

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatCode(code: string) {
  return `${code.slice(0, 4)} ${code.slice(4)}`
}

export function Pay() {
  const [state, setState] = useState<QrState>({ state: 'loading' })
  const [secondsRemaining, setSecondsRemaining] = useState(0)
  const [copied, setCopied] = useState(false)
  const inProgress = useRef(false)

  const generateQr = useCallback(async () => {
    if (inProgress.current)
      return
    inProgress.current = true
    setState({ state: 'loading' })
    try {
      const response = await api.post<QrPayment>('/employees/me/qr-code')
      const qr = response.data
      setState({ state: 'ready', qr, expiresAt: Date.now() + qr.expiresIn * 1000 })
    } catch (err) {
      setState({ state: 'error', message: errorMessage(err) })
    } finally {
      inProgress.current = false
    }
  }, [])

  useEffect(() => {
    generateQr()
  }, [generateQr])

  async function copyCode() {
    if (state.state !== 'ready')
      return
    await navigator.clipboard.writeText(state.qr.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  useEffect(() => {
    if (state.state !== 'ready')
      return
    const tick = () => {
      const remaining = Math.max(0, Math.round((state.expiresAt - Date.now()) / 1000))
      setSecondsRemaining(remaining)
      if (remaining === 0)
        generateQr()
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [state, generateQr])

  const totalDuration = state.state === 'ready' ? state.qr.expiresIn : 1
  const progress = Math.min(100, Math.max(0, (secondsRemaining / totalDuration) * 100))

  return (
    <div className="mx-auto w-full max-w-xl flex flex-col items-center gap-6 border border-line p-10 text-center">
      <span className="font-medium text-sm tracking-wider uppercase">
        Code de paiement
      </span>

      {state.state === 'loading' && (
        <div className="flex h-55 w-55 items-center justify-center border border-line bg-paper">
          <span className="font-serif text-base text-slate">Génération…</span>
        </div>
      )}

      {state.state === 'error' && (
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-55 w-55 items-center justify-center border border-danger bg-danger-light p-6">
            <span className="font-serif text-base text-danger">{state.message}</span>
          </div>
          <Button variant="secondary" onClick={generateQr}>
            Réessayer
          </Button>
        </div>
      )}

      {state.state === 'ready' && (
        <>
          <img
            src={state.qr.qrImage}
            alt="QR code à présenter au partenaire pour être scanné"
            width={220}
            height={220}
            className="border border-line"
          />

          <div className="flex w-full max-w-[16rem] flex-col gap-2">
            <div className="h-1 w-full bg-line">
              <div className="h-full bg-blue-primary transition-[width]" style={{ width: `${progress}%` }} />
            </div>
            <span className="font-sans text-sm text-slate tabular-nums">
              Valide encore {formatCountdown(secondsRemaining)}
            </span>
          </div>

          <span className="font-serif">
            Présentez ce QR à l'appareil du partenaire. Il se renouvelle automatiquement à expiration.
          </span>

          <div className="flex flex-col items-center gap-1 border border-line bg-paper px-6 py-3">
            <span className="font-sans text-[0.6875rem] font-bold tracking-[0.08em] text-slate uppercase">
              Code de secours
            </span>
            <span className="font-sans text-2xl font-bold text-blue-deep tabular-nums">
              {formatCode(state.qr.code)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={generateQr}>
              Générer un nouveau code
            </Button>
            <Button variant="tertiary" size="sm" onClick={copyCode}>
              {copied ? 'Copié !' : 'Copier le code'}
            </Button>
          </div>
          <span className="font-serif text-[0.8125rem] text-slate">
            Pas de scanner côté partenaire pour l'instant : communiquez-lui ce code à 8 chiffres, ou copiez-le.
          </span>
        </>
      )}
    </div>
  )
};
