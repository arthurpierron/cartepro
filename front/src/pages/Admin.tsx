import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../components/button'
import { Input } from '../components/input'
import { DataTable } from '../components/datatable'
import type { Column } from '../components/datatable'
import { SpaceNav } from '../components/spacenav'
import { Toggle } from '../components/toggle'
import { Amount } from '../components/amount'
import { ConfirmDialog } from '../components/confirmdialog'
import { SearchPicker } from '../components/searchpicker'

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

type StatutDossier = 'a_instruire' | 'agreee' | 'refusee'

interface DossierComplet extends Dossier {
  pieces: string
  piecesEtat: EtatColor
  statut: StatutDossier
  motifRefus?: string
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
  { ...DOSSIERS[0], pieces: 'Complet', piecesEtat: 'success', statut: 'a_instruire' },
  { ...DOSSIERS[1], pieces: 'Incomplet', piecesEtat: 'warning', statut: 'a_instruire' },
  { ...DOSSIERS[2], pieces: 'Complet', piecesEtat: 'success', statut: 'a_instruire' },
  { nom: 'Garage Lemoine', secteur: 'Automobile', siret: '445 021 998', depot: '19/08/2026', pieces: 'Incomplet', piecesEtat: 'warning', statut: 'a_instruire' },
  { nom: 'Cabinet Dentaire Roussel', secteur: 'Santé', siret: '221 087 543', depot: '14/08/2026', pieces: 'Complet', piecesEtat: 'success', statut: 'a_instruire' },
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

interface EmployeurAbondement {
  nom: string
  siren: string
  conventionSignee: string
  salariesInscrits: number
}

const EMPLOYEURS: EmployeurAbondement[] = [
  { nom: 'Acme SA', siren: '452 118 034', conventionSignee: '12/03/2026', salariesInscrits: 468 },
  { nom: 'Solaris SA', siren: '389 442 210', conventionSignee: '15/11/2025', salariesInscrits: 340 },
  { nom: 'Groupe Ferney', siren: '512 087 663', conventionSignee: '02/02/2026', salariesInscrits: 148 },
  { nom: 'Atelier Nord', siren: '298 776 541', conventionSignee: '20/06/2026', salariesInscrits: 77 },
  { nom: 'Cantine Part-Dieu', siren: '441 209 887', conventionSignee: '09/04/2026', salariesInscrits: 52 },
  { nom: 'Boulangerie Vasseur', siren: '812 456 789', conventionSignee: '03/03/2026', salariesInscrits: 12 },
]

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

function dossierCompletColumns(handlers: {
  onAgreer: (siret: string) => void
  onDemanderRefus: (siret: string) => void
}): Column<DossierComplet>[] {
  return [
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
      render: (d) => {
        if (d.statut === 'agreee') {
          return (
            <span className="text-sm">
              <EtatLabel color="success">Agréé</EtatLabel>
            </span>
          )
        }
        if (d.statut === 'refusee') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">
                <EtatLabel color="danger">Refusé</EtatLabel>
              </span>
              {d.motifRefus && <span className="text-[0.8125rem] text-slate">{d.motifRefus}</span>}
            </div>
          )
        }
        return (
          <div className="flex gap-2">
            <Button variant="primary" size="xs" onClick={() => handlers.onAgreer(d.siret)}>
              Agréer
            </Button>
            <Button variant="destructive" size="xs" onClick={() => handlers.onDemanderRefus(d.siret)}>
              Refuser
            </Button>
          </div>
        )
      },
    },
  ]
}

function compteColumns(handlers: {
  onConsulter: (compte: Compte) => void
  onDemanderSuspension: (identifiant: string) => void
  onReactiver: (identifiant: string) => void
}): Column<Compte>[] {
  return [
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
      render: (c) => (
        <div className="flex gap-2">
          <Button variant="secondary" size="xs" onClick={() => handlers.onConsulter(c)}>
            Consulter
          </Button>
          {c.etat === 'Suspendu' ? (
            <Button variant="secondary" size="xs" onClick={() => handlers.onReactiver(c.identifiant)}>
              Réactiver
            </Button>
          ) : (
            <Button variant="destructive" size="xs" onClick={() => handlers.onDemanderSuspension(c.identifiant)}>
              Suspendre
            </Button>
          )}
        </div>
      ),
    },
  ]
}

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

const STATUT_FILTRES: { key: StatutDossier; label: string }[] = [
  { key: 'a_instruire', label: 'À instruire' },
  { key: 'agreee', label: 'Agréées' },
  { key: 'refusee', label: 'Refusées' },
]

function DemandesView() {
  const [dossiers, setDossiers] = useState(DOSSIERS_COMPLETS)
  const [filtre, setFiltre] = useState<StatutDossier>('a_instruire')
  const [refusSiret, setRefusSiret] = useState<string | null>(null)
  const [motif, setMotif] = useState('')

  const dossierEnRefus = dossiers.find((d) => d.siret === refusSiret) ?? null
  const dossiersFiltres = dossiers.filter((d) => d.statut === filtre)

  function agreer(siret: string) {
    setDossiers((prev) => prev.map((d) => (d.siret === siret ? { ...d, statut: 'agreee' } : d)))
  }

  function demanderRefus(siret: string) {
    setMotif('')
    setRefusSiret(siret)
  }

  function confirmerRefus() {
    if (!refusSiret || !motif.trim()) return
    setDossiers((prev) =>
      prev.map((d) => (d.siret === refusSiret ? { ...d, statut: 'refusee', motifRefus: motif.trim() } : d)),
    )
    setRefusSiret(null)
    setMotif('')
  }

  return (
    <>
      <ViewHeader
        title="Demandes d'agrément"
        subtitle={`${dossiers.filter((d) => d.statut === 'a_instruire').length} dossier(s) en attente d'instruction.`}
        action={
          <div className="flex gap-2">
            {STATUT_FILTRES.map(({ key, label }) => {
              const active = key === filtre
              const count = dossiers.filter((d) => d.statut === key).length
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFiltre(key)}
                  className={[
                    'font-marianne cursor-pointer px-[0.875rem] py-[0.5625rem] text-sm',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
                    active
                      ? 'border border-copper bg-copper-light font-medium text-blue-deep'
                      : 'border border-line text-slate',
                  ].join(' ')}
                >
                  {label} · {count}
                </button>
              )
            })}
          </div>
        }
      />
      {dossiersFiltres.length > 0 ? (
        <DataTable
          columns={dossierCompletColumns({ onAgreer: agreer, onDemanderRefus: demanderRefus })}
          data={dossiersFiltres}
          rowKey={(d) => d.siret}
        />
      ) : (
        <div className="border border-line bg-white p-8 text-center font-spectral text-base text-slate">
          Aucun dossier dans cette catégorie.
        </div>
      )}
      <InfoBanner>
        Un refus ouvre un écran de confirmation où le motif est obligatoire : il est notifié au demandeur et conservé au
        dossier.
      </InfoBanner>

      <ConfirmDialog
        open={dossierEnRefus !== null}
        title={dossierEnRefus ? `Refuser le dossier de ${dossierEnRefus.nom}` : ''}
        description="Cette action est notifiée au demandeur et conservée dans le journal des actions. Elle est irréversible."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!motif.trim()}
        onConfirm={confirmerRefus}
        onCancel={() => setRefusSiret(null)}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : pièces manquantes, secteur non éligible…"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
        />
      </ConfirmDialog>
    </>
  )
}

function ComptesView({ onConsulter }: { onConsulter: () => void }) {
  const [comptes, setComptes] = useState(COMPTES)
  const [suspensionId, setSuspensionId] = useState<string | null>(null)
  const [motif, setMotif] = useState('')

  const compteEnSuspension = comptes.find((c) => c.identifiant === suspensionId) ?? null

  function demanderSuspension(identifiant: string) {
    setMotif('')
    setSuspensionId(identifiant)
  }

  function confirmerSuspension() {
    if (!suspensionId || !motif.trim()) return
    setComptes((prev) =>
      prev.map((c) => (c.identifiant === suspensionId ? { ...c, etat: 'Suspendu', etatColor: 'neutral' } : c)),
    )
    setSuspensionId(null)
    setMotif('')
  }

  function reactiver(identifiant: string) {
    setComptes((prev) =>
      prev.map((c) => (c.identifiant === identifiant ? { ...c, etat: 'Actif', etatColor: 'success' } : c)),
    )
  }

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
      <DataTable
        columns={compteColumns({ onConsulter, onDemanderSuspension: demanderSuspension, onReactiver: reactiver })}
        data={comptes}
        rowKey={(c) => c.identifiant}
      />

      <ConfirmDialog
        open={compteEnSuspension !== null}
        title={compteEnSuspension ? `Suspendre le compte de ${compteEnSuspension.nom}` : ''}
        description="Le titulaire perd l'accès à son compte jusqu'à réactivation. L'action est conservée dans le journal des actions."
        confirmLabel="Confirmer la suspension"
        confirmDisabled={!motif.trim()}
        onConfirm={confirmerSuspension}
        onCancel={() => setSuspensionId(null)}
      >
        <Input
          label="Motif de la suspension"
          placeholder="Ex. : usage non conforme, signalement partenaire…"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
        />
      </ConfirmDialog>
    </>
  )
}

function AbondementsView() {
  const [employeur, setEmployeur] = useState<EmployeurAbondement>(EMPLOYEURS[0])
  const [choixEmployeurOuvert, setChoixEmployeurOuvert] = useState(false)
  const [montant, setMontant] = useState(150)
  const [exclureAnciens, setExclureAnciens] = useState(true)

  const contratsExclus = exclureAnciens ? CONTRATS_EXCLUS_SI_FILTRE : 0
  const beneficiairesRetenus = employeur.salariesInscrits - contratsExclus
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
                {employeur.nom} · SIREN {employeur.siren}
              </span>
              <Button variant="tertiary" onClick={() => setChoixEmployeurOuvert(true)}>
                Modifier
              </Button>
            </div>
            <span className="font-spectral text-[0.9375rem] text-slate">
              Convention signée le {employeur.conventionSignee} · {employeur.salariesInscrits} salariés inscrits.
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
            <span className="font-marianne text-center text-[0.8125rem] text-slate">
              Agent C. Meunier · une confirmation sera demandée
            </span>
          </div>
        </aside>
      </div>

      <SearchPicker
        open={choixEmployeurOuvert}
        title="Choisir un employeur"
        items={EMPLOYEURS}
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
        {view === 'comptes' && <ComptesView onConsulter={() => setView('abondements')} />}
        {view === 'abondements' && <AbondementsView />}
      </main>
    </div>
  )
}

export default Admin
