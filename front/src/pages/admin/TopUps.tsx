import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { Amount } from '../../components/amount'
import { SearchPicker } from '../../components/searchpicker'
import { Chip } from '../../components/chip'
import { InfoBanner } from '../../components/infobanner'
import { beneficiaryColumns } from './columns'
import type { CreditState } from './columns'
import { formatEuros, formatSiren } from '../../lib/format'
import { AMOUNT_TIERS } from './mockData'
import { creditEmployee, fetchCompanies, fetchCompanyEmployees, fetchEmployeeBalance } from '../../api/admin'
import { ApiError } from '../../api/client'
import type { Beneficiary } from './types'

interface EmployerOption {
  id: string
  name: string
  siren: string
}

type EmployersState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; employers: EmployerOption[] }
  | { status: 'error'; message: string }

type BeneficiariesState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; beneficiaries: Beneficiary[]; total: number }
  | { status: 'error'; message: string }

export function TopUpsView() {
  const [employersState, setEmployersState] = useState<EmployersState>({ status: 'idle' })
  const [beneficiariesState, setBeneficiariesState] = useState<BeneficiariesState>({ status: 'idle' })
  const [employerId, setEmployerId] = useState<string | null>(null)
  const [beneficiaryPage, setBeneficiaryPage] = useState(1)
  const [employerPickerOpen, setEmployerPickerOpen] = useState(false)
  const [amount, setAmount] = useState(150)
  const [creditStates, setCreditStates] = useState<Record<string, CreditState>>({})
  const [balances, setBalances] = useState<Record<string, number>>({})

  function selectEmployer(id: string) {
    setEmployerId(id)
    setBeneficiaryPage(1)
  }

  function openEmployerPicker() {
    setEmployerPickerOpen(true)
    if (employersState.status === 'ready') return
    setEmployersState({ status: 'loading' })
    fetchCompanies()
      .then((companies) => {
        setEmployersState({
          status: 'ready',
          employers: companies.map((c) => ({ id: c.id, name: c.companyName, siren: c.siren })),
        })
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les employeurs n'ont pas pu être chargés."
        setEmployersState({ status: 'error', message })
      })
  }

  async function credit(beneficiary: Beneficiary) {
    setCreditStates((prev) => ({ ...prev, [beneficiary.id]: { status: 'loading' } }))
    try {
      const result = await creditEmployee(beneficiary.id, amount * 100)
      setCreditStates((prev) => ({ ...prev, [beneficiary.id]: { status: 'done', amountCents: amount * 100 } }))
      setBalances((prev) => ({ ...prev, [beneficiary.id]: result.balanceCents }))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Le crédit n'a pas pu être enregistré."
      setCreditStates((prev) => ({ ...prev, [beneficiary.id]: { status: 'error', message } }))
    }
  }

  useEffect(() => {
    if (!employerId)
      return
    setBeneficiariesState({ status: 'loading' })
    setCreditStates({})
    setBalances({})
    fetchCompanyEmployees(employerId, beneficiaryPage)
      .then(({ beneficiaries, total }) => {
        setBeneficiariesState({ status: 'ready', beneficiaries, total })
        Promise.all(beneficiaries.map((b) => fetchEmployeeBalance(b.id).then((balanceCents) => [b.id, balanceCents] as const)))
          .then((entries) => setBalances(Object.fromEntries(entries)))
          .catch(() => {
            // Solde secondaire à l'affichage : une erreur ici n'empêche pas de créditer.
          })
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les salariés n'ont pas pu être chargés."
        setBeneficiariesState({ status: 'error', message })
      })
  }, [employerId, beneficiaryPage])

  const employers = employersState.status === 'ready' ? employersState.employers : []
  const employerPickerEmptyMessage =
    employersState.status === 'loading'
      ? 'Chargement des employeurs…'
      : employersState.status === 'error'
        ? employersState.message
        : 'Aucune entreprise pour le moment : créez-en une depuis « Gestion des comptes » pour commencer.'
  const beneficiaries = beneficiariesState.status === 'ready' ? beneficiariesState.beneficiaries : []
  const beneficiariesTotal = beneficiariesState.status === 'ready' ? beneficiariesState.total : 0
  const employer = employers.find((e) => e.id === employerId) ?? null
  const totalToCredit = beneficiariesTotal * amount
  const creditedBeneficiaries = beneficiaries.filter((b) => creditStates[b.id]?.status === 'done').length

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
              {employer ? (
                <div className="flex flex-col gap-0.5">
                  <span className="font-sans text-[1.0625rem] text-ink">{employer.name}</span>
                  <span className="font-serif text-[0.8125rem] text-slate tabular-nums">
                    SIREN {formatSiren(employer.siren)}
                  </span>
                </div>
              ) : (
                <span className="font-sans text-[1.0625rem] text-ink">Aucun employeur sélectionné</span>
              )}
              <Button variant="tertiary" onClick={openEmployerPicker}>
                Modifier
              </Button>
            </div>
            {employerId && (
              <span className="font-serif text-[0.9375rem] text-slate">
                {beneficiariesTotal} salarié(s) rattaché(s) à cet employeur.
              </span>
            )}
          </div>

          {!employerId ? (
            <div className="font-serif border border-line bg-white p-8 text-center text-base text-slate">
              Choisissez un employeur pour commencer un abondement.
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                <span className="font-sans text-base font-bold text-blue-deep">Montant par salarié</span>
                <div className="flex flex-wrap gap-3">
                  {AMOUNT_TIERS.map((tier) => (
                    <Chip key={tier} active={tier === amount} onClick={() => setAmount(tier)} size="md">
                      {tier} €<span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
                    </Chip>
                  ))}
                </div>
                <Input
                  label="Autre montant"
                  type="number"
                  min={0}
                  step={1}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value) || 0)}
                  helperText="Ce montant est crédité immédiatement au clic sur « Créditer », salarié par salarié."
                  className="max-w-[16rem]"
                />
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-sans text-base font-bold text-blue-deep">Bénéficiaires</span>
                  <span className="font-sans text-sm text-slate">
                    {creditedBeneficiaries} / {beneficiaries.length} crédité(s) sur cette page
                  </span>
                </div>
                {beneficiariesState.status === 'loading' && (
                  <div className="font-serif border border-line bg-white p-6 text-center text-base text-slate">
                    Chargement des salariés…
                  </div>
                )}
                {beneficiariesState.status === 'error' && (
                  <div className="font-serif border border-danger bg-danger-light p-6 text-center text-base text-danger">
                    {beneficiariesState.message}
                  </div>
                )}
                {beneficiariesState.status === 'ready' &&
                  (beneficiaries.length === 0 ? (
                    <div className="font-serif border border-line bg-white p-6 text-center text-base text-slate">
                      Aucun salarié rattaché à cet employeur pour le moment.
                    </div>
                  ) : (
                    <DataTable
                      columns={beneficiaryColumns(amount, creditStates, balances, credit)}
                      data={beneficiaries}
                      pageSize={5}
                      pagination={{ page: beneficiaryPage, totalItems: beneficiariesTotal, onPageChange: setBeneficiaryPage }}
                      rowKey={(b) => b.id}
                    />
                  ))}
              </div>
            </>
          )}
        </div>

        {employerId && (
          <aside className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="font-sans text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
                Récapitulatif
              </span>
              <div className="font-sans flex flex-col gap-2 text-[0.9375rem]">
                <div className="flex justify-between gap-4">
                  <span className="text-slate">Bénéficiaires retenus</span>
                  <span className="font-medium text-blue-deep tabular-nums">{beneficiariesTotal}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate">Montant unitaire</span>
                  <Amount className="justify-end">
                    <span className="font-medium text-blue-deep tabular-nums">{formatEuros(amount)}</span>
                  </Amount>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1 border-t border-line pt-4">
              <span className="font-sans text-sm text-slate">Total si tous crédités</span>
              <Amount>
                <span className="font-sans text-[1.75rem] font-bold text-blue-deep tabular-nums">
                  {formatEuros(totalToCredit)}
                </span>
              </Amount>
            </div>

            <InfoBanner>
              Chaque « Créditer » exécute un vrai crédit du solde du salarié, journalisé au journal des actions.
              Il n'existe pas d'action d'annulation : vérifiez le montant avant de valider.
            </InfoBanner>
          </aside>
        )}
      </div>

      <SearchPicker
        open={employerPickerOpen}
        title="Choisir un employeur"
        items={employers}
        getKey={(e) => e.id}
        matches={(e, query) => e.name.toLowerCase().includes(query)}
        searchPlaceholder="Rechercher un employeur…"
        emptyMessage={
          employersState.status === 'ready' ? 'Aucun employeur ne correspond à cette recherche.' : employerPickerEmptyMessage
        }
        onSelect={(e) => {
          selectEmployer(e.id)
          setEmployerPickerOpen(false)
        }}
        onClose={() => setEmployerPickerOpen(false)}
        renderItem={(e) => (
          <div className="flex flex-col gap-0.5">
            <span className="text-[1.0625rem] text-ink">{e.name}</span>
            <span className="font-serif text-[0.8125rem] text-slate tabular-nums">SIREN {formatSiren(e.siren)}</span>
          </div>
        )}
      />
    </>
  )
}
