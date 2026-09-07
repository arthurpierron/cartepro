import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/button'
import { api, ApiError } from '../../lib/api'
import type { QrPaiement } from './types'

type QrState = { state: 'loading' } | { state: 'ready'; qr: QrPaiement; expiresAt: number } | { state: 'error'; message: string }

function messageErreur(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401)
      return 'Vous devez être connecté pour générer un code de paiement.'
    if (err.status === 403)
        return 'La génération de code est réservée aux comptes salariés.'
  }
  return 'Le code n’a pas pu être généré. Vérifiez votre connexion et réessayez.'
}

function formatCompteARebours(secondes: number) {
  const m = Math.floor(secondes / 60)
  const s = secondes % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function Pay() {
  const [etat, setEtat] = useState<QrState>({ state: 'loading' })
  const [secondesRestantes, setSecondesRestantes] = useState(0)
  // Empêche un appel concurrent : sans lui, chaque tick à 0 relancerait un fetch
  // tant que le précédent n'a pas eu le temps de faire passer `etat.state` à autre chose que 'pret'.
  const enCours = useRef(false)

  const generateQr = useCallback(async () => {
    if (enCours.current)
      return
    enCours.current = true
    setEtat({ state: 'loading' })
    try {
      const qr = await api.post<QrPaiement>('/api/v1/employees/me/qr-code')
      setEtat({ state: 'ready', qr, expiresAt: Date.now() + qr.expiresIn * 1000 })
    } catch (err) {
      setEtat({ state: 'error', message: messageErreur(err) })
    } finally {
      enCours.current = false
    }
  }, [])

  useEffect(() => {
    generateQr()
  }, [generateQr])

  useEffect(() => {
    if (etat.state !== 'ready')
      return
    const tick = () => {
      const reste = Math.max(0, Math.round((etat.expiresAt - Date.now()) / 1000))
      setSecondesRestantes(reste)
      if (reste === 0)
        generateQr()
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [etat, generateQr])

  const dureeTotale = etat.state === 'ready' ? etat.qr.expiresIn : 1
  const progression = Math.min(100, Math.max(0, (secondesRestantes / dureeTotale) * 100))

  return (
    <div className="mx-auto w-full max-w-xl flex flex-col items-center gap-6 border border-line p-10 text-center">
      <span className="font-medium text-sm tracking-wider uppercase">
        Code de paiement
      </span>

      {etat.state === 'loading' && (
        <div className="flex h-55 w-55 items-center justify-center border border-line bg-paper">
          <span className="font-spectral text-base text-slate">Génération…</span>
        </div>
      )}

      {etat.state === 'error' && (
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-55 w-55 items-center justify-center border border-danger bg-danger-light p-6">
            <span className="font-spectral text-base text-danger">{etat.message}</span>
          </div>
          <Button variant="secondary" onClick={generateQr}>
            Réessayer
          </Button>
        </div>
      )}

      {etat.state === 'ready' && (
        <>
          <img
            src={etat.qr.qrImage}
            alt="QR code à présenter au partenaire pour être scanné"
            width={220}
            height={220}
            className="border border-line"
          />

          <div className="flex w-full max-w-[16rem] flex-col gap-2">
            <div className="h-1 w-full bg-line">
              <div className="h-full bg-blue-primary transition-[width]" style={{ width: `${progression}%` }} />
            </div>
            <span className="font-marianne text-sm text-slate tabular-nums">
              Valide encore {formatCompteARebours(secondesRestantes)}
            </span>
          </div>

          <span className="font-spectral">
            Présentez ce code à l'appareil du partenaire. Il se renouvelle automatiquement à expiration.
          </span>

          <Button variant="secondary" size="sm" onClick={generateQr}>
            Générer un nouveau code
          </Button>
        </>
      )}
    </div>
  )
};
