import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../components/button'
import { Input } from '../components/input'
import { DataTable } from '../components/datatable'
import type { Column } from '../components/datatable'
import { SpaceNav } from '../components/spacenav'
import { Toggle } from '../components/toggle'
import { Amount } from '../components/amount'

type EtatColor = 'success' | 'warning' | 'danger' | 'neutral'

const ETAT_TEXT_CLASSES: Record<EtatColor, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-slate',
}

function EtatLabel({ children, color }: { children: ReactNode; color: EtatColor }) {
  return <span className={['font-medium', ETAT_TEXT_CLASSES[color]].join(' ')}>{children}</span>
}

interface Dossier {
  nom: string
  secteur: string
  siret: string
  depot: string
}

interface DossierComplet extends Dossier {
  pieces: string
  piecesEtat: EtatColor
}

interface Compte {
  nom: string
  identifiant: string
  type: string
  cree: string
  etat: string
  etatColor: EtatColor
}

interface AbondementEnCours {
  employeur: string
  etat: string
  etatColor: EtatColor
  montant: string
}

interface Beneficiaire {
  nom: string
  matricule: string
  solde: number
}

const DOSSIERS: Dossier[] = [
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
  { nom: 'Boulangerie Vasseur', secteur: 'Alimentation', siret: '812 456 789', depot: '28/08/2026' },
  { nom: 'Auto-École Fontaine', secteur: 'Formation', siret: '798 213 004', depot: '26/08/2026' },
  { nom: 'Pharmacie du Marché', secteur: 'Santé', siret: '534 902 117', depot: '22/08/2026' },
]

const DOSSIERS_COMPLETS: DossierComplet[] = [
  { ...DOSSIERS[0], pieces: 'Complet', piecesEtat: 'success' },
  { ...DOSSIERS[1], pieces: 'Incomplet', piecesEtat: 'warning' },
  { ...DOSSIERS[2], pieces: 'Complet', piecesEtat: 'success' },
  { nom: 'Garage Lemoine', secteur: 'Automobile', siret: '445 021 998', depot: '19/08/2026', pieces: 'Incomplet', piecesEtat: 'warning' },
  { nom: 'Cabinet Dentaire Roussel', secteur: 'Santé', siret: '221 087 543', depot: '14/08/2026', pieces: 'Complet', piecesEtat: 'success' },
]

const COMPTES: Compte[] = [
  { nom: 'M. Bertaud', identifiant: 'm.bertaud@solaris-sa.fr', type: 'Salarié', cree: '12/01/2026', etat: 'Actif', etatColor: 'success' },
  { nom: 'Boulangerie Vasseur', identifiant: '812 456 789 00021', type: 'Partenaire', cree: '03/03/2026', etat: 'Actif', etatColor: 'success' },
  { nom: 'Solaris SA', identifiant: 'contact@solaris-sa.fr', type: 'Employeur', cree: '15/11/2025', etat: 'Actif', etatColor: 'success' },
  { nom: 'Mme Kacem', identifiant: 'kacem@groupeferney.fr', type: 'Salarié', cree: '22/04/2026', etat: 'Suspendu', etatColor: 'neutral' },
  { nom: 'Traiteur Bellecour', identifiant: '817 553 221 00014', type: 'Partenaire', cree: '08/02/2026', etat: 'Actif', etatColor: 'success' },
]

const ABONDEMENTS_EN_COURS: AbondementEnCours[] = [
  { employeur: 'Solaris SA', etat: 'Virement reçu', etatColor: 'success', montant: '42 000 €' },
  { employeur: 'Groupe Ferney', etat: 'En attente de virement', etatColor: 'warning', montant: '18 500 €' },
  { employeur: 'Atelier Nord', etat: 'Virement reçu', etatColor: 'success', montant: '9 200 €' },
]

const EMPLOYEUR_ABONDEMENT = {
  nom: 'Acme SA',
  siren: '452 118 034',
  conventionSignee: '12/03/2026',
  salariesInscrits: 468,
}

const CONTRATS_EXCLUS_SI_FILTRE = 46

const AMOUNT_TIERS = [80, 120, 150]

const BENEFICIAIRES: Beneficiaire[] = [
  { nom: 'Salomé Reyes', matricule: 'A-04412', solde: 187.4 },
  { nom: 'Malik Karam', matricule: 'A-04418', solde: 12 },
  { nom: 'Lucie Ferrand', matricule: 'A-04431', solde: 0 },
  { nom: 'Youssef Bahri', matricule: 'A-04447', solde: 64.8 },
]

const euroFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
function formatEuros(value: number) {
  return euroFormatter.format(value)
}

const DOSSIER_COLUMNS: Column<Dossier>[] = [
  {
    key: 'nom',
    header: 'Demandeur',
    width: '1fr',
    render: (d) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{d.nom}</span>
        <span className="text-[0.8125rem] text-slate">{d.secteur}</span>
      </div>
    ),
  },
  { key: 'siret', header: 'SIRET', width: '8.75rem', render: (d) => <span className="text-sm text-slate tabular-nums">{d.siret}</span> },
  { key: 'depot', header: 'Dépôt', width: '6.875rem', render: (d) => <span className="text-sm text-slate">{d.depot}</span> },
]

const DOSSIER_COMPLET_COLUMNS: Column<DossierComplet>[] = [
  ...DOSSIER_COLUMNS,
  {
    key: 'pieces',
    header: 'Pièces',
    width: '7.5rem',
    render: (d) => (
      <span className="text-sm">
        <EtatLabel color={d.piecesEtat}>{d.pieces}</EtatLabel>
      </span>
    ),
  },
  {
    key: 'action',
    header: 'Action',
    width: '11.875rem',
    cardFullWidth: true,
    render: () => (
      <div className="flex gap-2">
        <Button variant="primary" size="xs">
          Agréer
        </Button>
        <Button variant="destructive" size="xs">
          Refuser
        </Button>
      </div>
    ),
  },
]

const COMPTE_COLUMNS: Column<Compte>[] = [
  {
    key: 'nom',
    header: 'Compte',
    width: '1fr',
    render: (c) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-ink">{c.nom}</span>
        <span className="text-[0.8125rem] text-slate">{c.identifiant}</span>
      </div>
    ),
  },
  { key: 'type', header: 'Type', width: '8.75rem', render: (c) => <span className="text-sm text-slate">{c.type}</span> },
  { key: 'cree', header: 'Créé le', width: '8.125rem', render: (c) => <span className="text-sm text-slate tabular-nums">{c.cree}</span> },
  {
    key: 'etat',
    header: 'État',
    width: '6.875rem',
    render: (c) => (
      <span className="text-sm">
        <EtatLabel color={c.etatColor}>{c.etat}</EtatLabel>
      </span>
    ),
  },
  {
    key: 'action',
    header: 'Action',
    width: '13.125rem',
    cardFullWidth: true,
    render: () => (
      <div className="flex gap-2">
        <Button variant="secondary" size="xs">
          Consulter
        </Button>
        <Button variant="destructive" size="xs">
          Suspendre
        </Button>
      </div>
    ),
  },
]

function beneficiaireColumns(montant: number): Column<Beneficiaire>[] {
  return [
    { key: 'nom', header: 'Salarié', width: '1fr', render: (b) => <span className="text-ink">{b.nom}</span> },
    {
      key: 'matricule',
      header: 'Matricule',
      width: '7rem',
      render: (b) => <span className="text-slate tabular-nums">{b.matricule}</span>,
    },
    {
      key: 'solde',
      header: 'Solde',
      width: '8.5rem',
      align: 'right',
      render: (b) => <Amount className="justify-end">{formatEuros(b.solde)}</Amount>,
    },
    {
      key: 'apres',
      header: 'Après',
      width: '8.5rem',
      align: 'right',
      render: (b) => (
        <Amount className="justify-end">
          <span className="font-bold text-blue-deep">{formatEuros(b.solde + montant)}</span>
        </Amount>
      ),
    },
  ]
}

function KpiCard({
  label,
  value,
  caption,
  valueClassName,
  monetary,
}: {
  label: string
  value: string
  caption: string
  valueClassName?: string
  monetary?: boolean
}) {
  const valueEl = (
    <span className={['font-marianne text-[1.75rem] font-bold tabular-nums', valueClassName ?? 'text-blue-deep'].join(' ')}>
      {value}
    </span>
  )

  return (
    <div className="flex flex-col gap-[0.3125rem] bg-white p-5">
      <span className="font-marianne text-[0.8125rem] font-medium tracking-[0.06em] text-slate uppercase">{label}</span>
      {monetary ? <Amount>{valueEl}</Amount> : valueEl}
      <span className="font-spectral text-sm text-slate">{caption}</span>
    </div>
  )
}

function ViewHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">{title}</span>
        {subtitle && <span className="font-spectral text-[1.0625rem] text-slate">{subtitle}</span>}
      </div>
      {action}
    </div>
  )
}

function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="font-spectral border-l-4 border-blue-primary bg-blue-light px-[1.375rem] py-[1.125rem] text-base leading-[1.55] text-blue-deep">
      {children}
    </div>
  )
}

type AdminView = 'tdb' | 'demandes' | 'comptes' | 'abondements'

const NAV_ITEMS: { key: AdminView; label: string }[] = [
  { key: 'tdb', label: 'Tableau de bord' },
  { key: 'demandes', label: "Demandes d'agrément · 27" },
  { key: 'comptes', label: 'Gestion des comptes' },
  { key: 'abondements', label: 'Abondements employeurs' },
]

function DashboardView({ onGererAbondements }: { onGererAbondements: () => void }) {
  return (
    <>
      <ViewHeader title="Tableau de bord national" />
      <div className="grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
        <KpiCard label="Crédits émis" value="184,2 M€" caption="Cumul 2026" monetary />
        <KpiCard label="Taux d'usage" value="71,4 %" caption="Crédits consommés" />
        <KpiCard label="Partenaires agréés" value="12 841" caption="+ 312 ce mois" />
        <KpiCard label="Salariés dotés" value="406 730" caption="2 914 employeurs" />
      </div>
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-2">
        <div className="border border-line">
          <div className="flex items-baseline justify-between gap-4 border-b border-line px-[1.375rem] py-[1.125rem]">
            <span className="font-marianne text-xl font-bold text-blue-deep">Demandes à instruire</span>
          </div>
          <DataTable columns={DOSSIER_COLUMNS} data={DOSSIERS} rowKey={(d) => d.siret} />
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-[0.875rem] border border-line p-[1.375rem]">
            <span className="font-marianne text-lg font-bold text-blue-deep">Abondements en cours</span>
            {ABONDEMENTS_EN_COURS.map((a) => (
              <div key={a.employeur} className="flex justify-between gap-3 border-t border-line pt-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-marianne text-[0.9375rem] font-medium text-ink">{a.employeur}</span>
                  <span className="font-marianne text-[0.8125rem]">
                    <EtatLabel color={a.etatColor}>{a.etat}</EtatLabel>
                  </span>
                </div>
                <Amount className="justify-end">
                  <span className="font-marianne text-[0.9375rem] font-medium whitespace-nowrap text-blue-deep tabular-nums">
                    {a.montant}
                  </span>
                </Amount>
              </div>
            ))}
            <Button variant="secondary" onClick={onGererAbondements}>
              Gérer les abondements
            </Button>
          </div>
          <div className="flex flex-col gap-3 border border-line p-[1.375rem]">
            <span className="font-marianne text-lg font-bold text-blue-deep">Usage par région</span>
            <div
              className="flex h-[8.125rem] items-center justify-center"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(135deg, var(--color-disabled-bg) 0 0.5rem, var(--color-paper) 0.5rem 1rem)',
              }}
            >
              <span className="border border-line bg-white px-[0.625rem] py-[0.375rem] font-mono text-xs text-slate">
                carte choroplèthe
              </span>
            </div>
            <span className="font-spectral text-sm leading-[1.5] text-slate">
              Échelle en 5 paliers de bleu institutionnel, valeur chiffrée accessible au survol et en tableau.
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

function DemandesView() {
  return (
    <>
      <ViewHeader
        title="Demandes d'agrément"
        subtitle="27 dossiers en attente d'instruction, dont 4 depuis plus de 15 jours."
        action={
          <div className="flex gap-2">
            <span className="font-marianne border border-copper bg-copper-light px-[0.875rem] py-[0.5625rem] text-sm font-medium text-blue-deep">
              À instruire
            </span>
            <span className="font-marianne border border-line px-[0.875rem] py-[0.5625rem] text-sm text-slate">Agréées</span>
            <span className="font-marianne border border-line px-[0.875rem] py-[0.5625rem] text-sm text-slate">Refusées</span>
          </div>
        }
      />
      <DataTable columns={DOSSIER_COMPLET_COLUMNS} data={DOSSIERS_COMPLETS} rowKey={(d) => d.siret} />
      <InfoBanner>
        Un refus ouvre un écran de confirmation où le motif est obligatoire : il est notifié au demandeur et conservé au
        dossier.
      </InfoBanner>
    </>
  )
}

function ComptesView() {
  return (
    <>
      <ViewHeader
        title="Gestion des comptes"
        subtitle="Comptes salariés, partenaires et employeurs."
        action={
          <Input
            label="Rechercher un compte, un SIRET ou un courriel"
            hideLabel
            placeholder="Rechercher un compte, un SIRET, un courriel"
            className="w-full sm:w-[22.5rem]"
          />
        }
      />
      <DataTable columns={COMPTE_COLUMNS} data={COMPTES} rowKey={(c) => c.identifiant} />
    </>
  )
}

function AbondementsView() {
  const [montant, setMontant] = useState(150)
  const [exclureAnciens, setExclureAnciens] = useState(true)

  const contratsExclus = exclureAnciens ? CONTRATS_EXCLUS_SI_FILTRE : 0
  const beneficiairesRetenus = EMPLOYEUR_ABONDEMENT.salariesInscrits - contratsExclus
  const totalACrediter = beneficiairesRetenus * montant

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">Abondement employeur</span>
          <span className="font-spectral text-[1.0625rem] text-slate">
            Créditer les CartePro des salariés d'un employeur pour la campagne en cours.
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
                {EMPLOYEUR_ABONDEMENT.nom} · SIREN {EMPLOYEUR_ABONDEMENT.siren}
              </span>
              <Button variant="tertiary">Modifier</Button>
            </div>
            <span className="font-spectral text-[0.9375rem] text-slate">
              Convention signée le {EMPLOYEUR_ABONDEMENT.conventionSignee} · {EMPLOYEUR_ABONDEMENT.salariesInscrits}{' '}
              salariés inscrits.
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <span className="font-marianne text-base font-bold text-blue-deep">Montant par salarié</span>
            <div className="flex flex-wrap gap-3">
              {AMOUNT_TIERS.map((tier) => {
                const active = tier === montant
                return (
                  <button
                    key={tier}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMontant(tier)}
                    className={[
                      'font-marianne flex min-h-[3rem] min-w-[6rem] cursor-pointer flex-col items-center gap-1 px-[1.5rem] py-[0.625rem] text-base',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
                      active
                        ? 'border border-copper bg-copper-light font-medium text-blue-deep'
                        : 'border border-line bg-white font-normal text-ink',
                    ].join(' ')}
                  >
                    {tier} €<span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
                  </button>
                )
              })}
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
            <Button variant="tertiary">Voir les {beneficiairesRetenus} bénéficiaires</Button>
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
            <Button variant="secondary" fullWidth>
              Enregistrer en brouillon
            </Button>
            <span className="font-marianne text-center text-[0.8125rem] text-slate">
              Agent C. Meunier · une confirmation sera demandée
            </span>
          </div>
        </aside>
      </div>
    </>
  )
}

function Admin() {
  const [view, setView] = useState<AdminView>('tdb')

  return (
    <div className="min-h-screen bg-paper">
      <div className="bg-white px-6">
        <SpaceNav variant="tabs" activeKey={view} onChange={(key) => setView(key as AdminView)} items={NAV_ITEMS} />
      </div>

      <main className="flex flex-col gap-7 p-7">
        {view === 'tdb' && <DashboardView onGererAbondements={() => setView('abondements')} />}
        {view === 'demandes' && <DemandesView />}
        {view === 'comptes' && <ComptesView />}
        {view === 'abondements' && <AbondementsView />}
      </main>
    </div>
  )
}

export default Admin
