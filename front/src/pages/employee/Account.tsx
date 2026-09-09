import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { fetchEmployeeEmail, updateEmployeeEmail } from '../../api/employee'
import { ApiError } from '../../api/client'

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; email: string }
  | { status: 'error'; message: string }

export function Account() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [draftEmail, setDraftEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetchEmployeeEmail()
      .then((email) => {
        setLoadingState({ status: 'ready', email })
        setDraftEmail(email)
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Votre compte n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  if (loadingState.status === 'loading') {
    return <div className="font-serif p-8 text-center text-base text-slate">Chargement de votre compte…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  const isModified = draftEmail !== loadingState.email

  async function saveEmail() {
    setSaveError(null)
    setSaved(false)
    setSaving(true)
    try {
      const email = await updateEmployeeEmail(draftEmail)
      setLoadingState({ status: 'ready', email })
      setDraftEmail(email)
      setSaved(true)
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Le courriel n'a pas pu être mis à jour.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <ViewHeader title="Mon compte" subtitle="Identifiant utilisé pour vous connecter." />

      <form
        className="flex flex-col gap-5 border border-line bg-white p-6"
        onSubmit={(e) => {
          e.preventDefault()
          saveEmail()
        }}
      >
        {saveError && <InfoBanner color="danger">{saveError}</InfoBanner>}
        {saved && !saveError && <InfoBanner>Courriel mis à jour.</InfoBanner>}

        <Input
          label="Courriel de connexion"
          type="email"
          value={draftEmail}
          onChange={(e) => {
            setSaved(false)
            setSaveError(null)
            setDraftEmail(e.target.value)
          }}
          helperText="Prénom, nom et entreprise de rattachement restent du ressort de l'administration."
        />

        <Button type="submit" variant="primary" disabled={!isModified || saving} className="self-start">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </form>
    </div>
  )
}
