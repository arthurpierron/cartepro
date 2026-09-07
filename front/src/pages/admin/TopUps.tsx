import { useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { Toggle } from '../../components/toggle'
import { Amount } from '../../components/amount'
import { SearchPicker } from '../../components/searchpicker'
import { Chip } from '../../components/chip'
import { InfoBanner } from '../../components/infobanner'
import { beneficiaireColumns } from './columns'
import { formatEuros } from '../../lib/format'
import { AMOUNT_TIERS, BENEFICIAIRES, EMPLOYEURS_HORS_RESEAU, TAUX_CONTRATS_EXCLUS } from './mockData'
import { CATALOGUE } from '../../lib/catalog'
import type { Employeur } from '../../lib/catalog'

export function AbondementsView({ employeursCrees }: { employeursCrees: Employeur[] }) {
  const employeurs = [...CATALOGUE, ...EMPLOYEURS_HORS_RESEAU, ...employeursCrees]

  const [employeur, setEmployeur] = useState<Employeur>(employeurs[0])
  const [choixEmployeurOuvert, setChoixEmployeurOuvert] = useState(false)
  const [montant, setMontant] = useState(150)
  const [exclureAnciens, setExclureAnciens] = useState(true)

  const contratsExclus = exclureAnciens ? Math.round(employeur.salariesInscrits * TAUX_CONTRATS_EXCLUS) : 0
  const beneficiairesRetenus = employeur.salariesInscrits - contratsExclus
  const totalACrediter = beneficiairesRetenus * montant

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">Abondement employeur</span>
          <span className="font-spectral text-[1.0625rem] text-slate">
            Créditer les TicketTout des salariés d'un employeur pour la campagne en cours.
          </span>
        </div>
        <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-copper uppercase">
          Campagne septembre 2026
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <span className="font-marianne text-base font-bold text-blue-deep">Employeur</span>
            <div className="flex items-center justify-between gap-4 border border-line bg-white px-[1rem] py-[0.8125rem]">
              <span className="font-marianne text-[1.0625rem] text-ink">
                {employeur.nom} · SIREN {employeur.siren}
              </span>
              <Button variant="tertiary" onClick={() => setChoixEmployeurOuvert(true)}>
                Modifier
              </Button>
            </div>
            <span className="font-spectral text-[0.9375rem] text-slate">
              Convention signée le {employeur.conventionSignee} · {employeur.salariesInscrits} salariés inscrits.
              {' '}Employeur manquant ?{' '}
              <span className="text-copper">Créez-le depuis Gestion des comptes.</span>
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <span className="font-marianne text-base font-bold text-blue-deep">Montant par salarié</span>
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
              helperText="Simulation — aucun montant n'est engagé tant que l'abondement n'est pas exécuté."
              className="max-w-[16rem]"
            />
          </div>

          <Toggle
            checked={exclureAnciens}
            onChange={setExclureAnciens}
            label="Exclure les contrats s'achevant avant le 01/09"
          />

          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-marianne text-base font-bold text-blue-deep">Bénéficiaires</span>
              <span className="font-marianne text-sm text-slate">
                {beneficiairesRetenus} salariés retenus · {contratsExclus} exclus
              </span>
            </div>
            <DataTable columns={beneficiaireColumns(montant)} data={BENEFICIAIRES} rowKey={(b) => b.matricule} />
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">
              Récapitulatif
            </span>
            <div className="font-marianne flex flex-col gap-2 text-[0.9375rem]">
              <div className="flex justify-between gap-4">
                <span className="text-slate">Bénéficiaires retenus</span>
                <span className="font-medium text-blue-deep tabular-nums">{beneficiairesRetenus}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate">Montant unitaire</span>
                <Amount className="justify-end">
                  <span className="font-medium text-blue-deep tabular-nums">{formatEuros(montant)}</span>
                </Amount>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate">Contrats exclus</span>
                <span className="font-medium text-blue-deep tabular-nums">{contratsExclus}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t border-line pt-4">
            <span className="font-marianne text-sm text-slate">Total à créditer</span>
            <Amount>
              <span className="font-marianne text-[1.75rem] font-bold text-blue-deep tabular-nums">
                {formatEuros(totalACrediter)}
              </span>
            </Amount>
          </div>

          <InfoBanner>
            Opération horodatée, signée et consultable au journal des actions. Elle est irréversible.
          </InfoBanner>

          <div className="flex flex-col gap-3">
            <Button variant="primary" fullWidth>
              Exécuter l'abondement
            </Button>
            <span className="font-marianne text-center text-[0.8125rem] text-slate">
              Agent C. Meunier · une confirmation sera demandée
            </span>
          </div>
        </aside>
      </div>

      <SearchPicker
        open={choixEmployeurOuvert}
        title="Choisir un employeur"
        items={employeurs}
        getKey={(e) => e.siren}
        matches={(e, query) => e.nom.toLowerCase().includes(query) || e.siren.includes(query)}
        searchPlaceholder="Rechercher un employeur, un SIREN…"
        emptyMessage="Aucun employeur ne correspond à cette recherche."
        onSelect={(e) => {
          setEmployeur(e)
          setChoixEmployeurOuvert(false)
        }}
        onClose={() => setChoixEmployeurOuvert(false)}
        renderItem={(e) => (
          <>
            <span className="text-[1.0625rem] text-ink">{e.nom}</span>
            <span className="text-[0.8125rem] text-slate">
              SIREN {e.siren} · {e.salariesInscrits} salariés inscrits
            </span>
          </>
        )}
      />
    </>
  )
}
