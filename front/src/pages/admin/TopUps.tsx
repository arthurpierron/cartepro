import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { Amount } from '../../components/amount'
import { SearchPicker } from '../../components/searchpicker'
import { Chip } from '../../components/chip'
import { InfoBanner } from '../../components/infobanner'
import { beneficiaireColumns } from './columns'
import type { CreditState } from './columns'
import { formatEuros } from '../../lib/format'
import { AMOUNT_TIERS } from './mockData'
import { creditEmployee, fetchApprovedEmployees } from '../../api/admin'
import { ApiError } from '../../api/client'
import type { Beneficiaire } from './types'

interface EmployeurOption {
  id: string
  nom: string
}

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; beneficiaires: Beneficiaire[] }
  | { status: 'error'; message: string }

export function AbondementsView() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [employeurId, setEmployeurId] = useState<string | null>(null)
  const [choixEmployeurOuvert, setChoixEmployeurOuvert] = useState(false)
  const [montant, setMontant] = useState(150)
  const [creditStates, setCreditStates] = useState<Record<string, CreditState>>({})

  async function crediter(beneficiaire: Beneficiaire) {
    setCreditStates((prev) => ({ ...prev, [beneficiaire.id]: { status: 'loading' } }))
    try {
      await creditEmployee(beneficiaire.id, montant * 100)
      setCreditStates((prev) => ({ ...prev, [beneficiaire.id]: { status: 'done', amountCents: montant * 100 } }))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Le crédit n'a pas pu être enregistré."
      setCreditStates((prev) => ({ ...prev, [beneficiaire.id]: { status: 'error', message } }))
    }
  }

  useEffect(() => {
    fetchApprovedEmployees()
      .then((beneficiaires) => {
        setLoadingState({ status: 'ready', beneficiaires })
        setEmployeurId((prev) => prev ?? beneficiaires[0]?.employeurId ?? null)
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les salariés n'ont pas pu être chargés."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  const tousLesBeneficiaires = useMemo(
    () => (loadingState.status === 'ready' ? loadingState.beneficiaires : []),
    [loadingState],
  )

  const employeurs = useMemo(() => {
    const parEmployeur = new Map<string, EmployeurOption>()
    for (const b of tousLesBeneficiaires) {
      if (!parEmployeur.has(b.employeurId)) {
        parEmployeur.set(b.employeurId, { id: b.employeurId, nom: b.employeurNom })
      }
    }
    return [...parEmployeur.values()]
  }, [tousLesBeneficiaires])

  const employeur = employeurs.find((e) => e.id === employeurId) ?? null
  const beneficiaires = tousLesBeneficiaires.filter((b) => b.employeurId === employeurId)
  const totalACrediter = beneficiaires.length * montant
  const beneficiairesCredites = beneficiaires.filter((b) => creditStates[b.id]?.status === 'done').length

  if (loadingState.status === 'loading') {
    return <div className="font-serif p-8 text-center text-base text-slate">Chargement des salariés…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  if (employeurs.length === 0) {
    return (
      <div className="font-serif border border-line bg-white p-8 text-center text-base text-slate">
        Aucun salarié rattaché pour le moment : un employeur n'apparaît ici qu'une fois son premier rattachement validé.
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[1.75rem] font-bold text-blue-deep">Abondement employeur</span>
          <span className="font-serif text-[1.0625rem] text-slate">
            Créditer les crédits des salariés d'un employeur pour la campagne en cours.
          </span>
        </div>
        <span className="font-sans text-[0.8125rem] font-medium tracking-[0.06em] text-copper uppercase">
          Campagne septembre 2026
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <span className="font-sans text-base font-bold text-blue-deep">Employeur</span>
            <div className="flex items-center justify-between gap-4 border border-line bg-white px-[1rem] py-[0.8125rem]">
              <span className="font-sans text-[1.0625rem] text-ink">{employeur?.nom}</span>
              <Button variant="tertiary" onClick={() => setChoixEmployeurOuvert(true)}>
                Modifier
              </Button>
            </div>
            <span className="font-serif text-[0.9375rem] text-slate">
              {beneficiaires.length} salarié(s) rattaché(s) et validé(s).
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <span className="font-sans text-base font-bold text-blue-deep">Montant par salarié</span>
            <div className="flex flex-wrap gap-3">
              {AMOUNT_TIERS.map((tier) => (
                <Chip key={tier} active={tier === montant} onClick={() => setMontant(tier)} size="md">
                  {tier} €<span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
                </Chip>
              ))}
            </div>
            <Input
              label="Autre montant"
              type="number"
              min={0}
              step={1}
              value={montant}
              onChange={(e) => setMontant(Number(e.target.value) || 0)}
              helperText="Ce montant est crédité immédiatement au clic sur « Créditer », salarié par salarié."
              className="max-w-[16rem]"
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-sans text-base font-bold text-blue-deep">Bénéficiaires</span>
              <span className="font-sans text-sm text-slate">
                {beneficiairesCredites} / {beneficiaires.length} crédité(s)
              </span>
            </div>
            <DataTable
              columns={beneficiaireColumns(montant, creditStates, crediter)}
              data={beneficiaires}
              rowKey={(b) => b.id}
            />
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-sans text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Récapitulatif
            </span>
            <div className="font-sans flex flex-col gap-2 text-[0.9375rem]">
              <div className="flex justify-between gap-4">
                <span className="text-slate">Bénéficiaires retenus</span>
                <span className="font-medium text-blue-deep tabular-nums">{beneficiaires.length}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate">Montant unitaire</span>
                <Amount className="justify-end">
                  <span className="font-medium text-blue-deep tabular-nums">{formatEuros(montant)}</span>
                </Amount>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t border-line pt-4">
            <span className="font-sans text-sm text-slate">Total si tous crédités</span>
            <Amount>
              <span className="font-sans text-[1.75rem] font-bold text-blue-deep tabular-nums">
                {formatEuros(totalACrediter)}
              </span>
            </Amount>
          </div>

          <InfoBanner>
            Chaque « Créditer » exécute un vrai crédit du solde du salarié, journalisé au journal des actions.
            Il n'existe pas d'action d'annulation : vérifiez le montant avant de valider.
          </InfoBanner>
        </aside>
      </div>

      <SearchPicker
        open={choixEmployeurOuvert}
        title="Choisir un employeur"
        items={employeurs}
        getKey={(e) => e.id}
        matches={(e, query) => e.nom.toLowerCase().includes(query)}
        searchPlaceholder="Rechercher un employeur…"
        emptyMessage="Aucun employeur ne correspond à cette recherche."
        onSelect={(e) => {
          setEmployeurId(e.id)
          setChoixEmployeurOuvert(false)
        }}
        onClose={() => setChoixEmployeurOuvert(false)}
        renderItem={(e) => <span className="text-[1.0625rem] text-ink">{e.nom}</span>}
      />
    </>
  )
}
