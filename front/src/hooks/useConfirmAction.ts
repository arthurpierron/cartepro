import { useState } from 'react'

// Factorise le motif "action destructrice avec confirmation + motif obligatoire"
// (refus de dossier, suspension de compte...) pour ne pas retaper la même paire
// d'états (id en attente + motif) à chaque nouvel écran.
export function useConfirmAction<Id extends string>() {
  const [pendingId, setPendingId] = useState<Id | null>(null)
  const [reason, setReason] = useState('')

  function request(id: Id) {
    setReason('')
    setPendingId(id)
  }

  function cancel() {
    setPendingId(null)
    setReason('')
  }

  function confirm(action: (id: Id, reason: string) => void) {
    if (!pendingId || !reason.trim()) return
    action(pendingId, reason.trim())
    setPendingId(null)
    setReason('')
  }

  return { pendingId, reason, setReason, request, cancel, confirm, isOpen: pendingId !== null }
}
