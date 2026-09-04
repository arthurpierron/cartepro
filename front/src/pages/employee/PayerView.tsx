import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../components/button'
import { api, ApiError } from '../../lib/api'
import type { QrPaiement } from './types'

type Etat = { phase: 'chargement' } | { phase: 'pret'; qr: QrPaiement; expiresAt: number } | { phase: 'erreur'; message: string }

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

export function PayerView() {
  const [etat, setEtat] = useState<Etat>({ phase: 'chargement' })
  const [secondesRestantes, setSecondesRestantes] = useState(0)
  // Empêche un appel concurrent : sans lui, chaque tick à 0 relancerait un fetch
  // tant que le précédent n'a pas eu le temps de faire passer `etat.phase` à autre chose que 'pret'.
  const enCours = useRef(false)

  const genererQr = useCallback(async () => {
    if (enCours.current)
      return
    enCours.current = true
    setEtat({ phase: 'chargement' })
    try {
      const qr = await api.post<QrPaiement>('/api/v1/employees/me/qr-code')
      setEtat({ phase: 'pret', qr, expiresAt: Date.now() + qr.expiresIn * 1000 })
    } catch (err) {
      setEtat({ phase: 'erreur', message: messageErreur(err) })
    } finally {
      enCours.current = false
    }
  }, [])

  useEffect(() => {
    genererQr()
  }, [genererQr])

  useEffect(() => {
    if (etat.phase !== 'pret')
      return
    const tick = () => {
      const reste = Math.max(0, Math.round((etat.expiresAt - Date.now()) / 1000))
      setSecondesRestantes(reste)
      if (reste === 0)
        genererQr()
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [etat, genererQr])

  const dureeTotale = etat.phase === 'pret' ? etat.qr.expiresIn : 1
  const progression = Math.min(100, Math.max(0, (secondesRestantes / dureeTotale) * 100))

  return (
    <div className="mx-auto flex w-full max-w-[36rem] flex-col items-center gap-6 border border-line bg-white p-10 text-center">
      <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
        Code de paiement
      </span>

      {etat.phase === 'chargement' && (
        <div className="flex h-[13.75rem] w-[13.75rem] items-center justify-center border border-line">
          <span className="font-spectral text-base text-slate">Génération…</span>
        </div>
      )}

      {etat.phase === 'erreur' && (
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-[13.75rem] w-[13.75rem] items-center justify-center border border-danger bg-danger-light p-6">
            <span className="font-spectral text-base text-danger">{etat.message}</span>
          </div>
          <Button variant="secondary" onClick={genererQr}>
            Réessayer
          </Button>
        </div>
      )}

      {etat.phase === 'pret' && (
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

          <span className="font-spectral max-w-[36ch] text-base text-slate">
            Présentez ce code à l'appareil du partenaire. Il se renouvelle automatiquement à expiration.
          </span>

          <Button variant="secondary" size="sm" onClick={genererQr}>
            Générer un nouveau code
          </Button>
        </>
      )}
    </div>
  )
}
