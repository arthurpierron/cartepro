import { useState } from 'react'
import { Button } from '../components/button'
import { Input } from '../components/input'
import { Badge } from '../components/badge'
import { SpaceNav } from '../components/spacenav'
import { DataTable } from '../components/datatable'
import type { Column } from '../components/datatable'
import type { ReactNode } from 'react'

interface TransactionRow {
  date: string
  partenaire: string
  montant: string
  etat: 'Validée' | 'En attente' | 'Refusée'
}

const TRANSACTIONS: TransactionRow[] = [
  { date: '28/08/2026', partenaire: 'KostumParty', montant: '12,40 €', etat: 'Validée' },
  { date: '27/08/2026', partenaire: 'Chapelier Fontaine', montant: '34,00 €', etat: 'En attente' },
  { date: '25/08/2026', partenaire: 'Glaces Artisanales Corrèze', montant: '8,90 €', etat: 'Refusée' },
]

const ETAT_CLASSES: Record<TransactionRow['etat'], string> = {
  Validée: 'text-success',
  'En attente': 'text-warning',
  Refusée: 'text-danger',
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 border border-line bg-white p-8">
      <h2 className="font-marianne text-[1.1875rem] font-bold text-blue-deep">{title}</h2>
      {children}
    </section>
  )
}

function toComparableDate(date: string) {
  const [day, month, year] = date.split('/')
  return `${year}-${month}-${day}`
}

function Home() {
  const [tab, setTab] = useState('carte')
  const [bottomTab, setBottomTab] = useState('carte')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  const sortedTransactions = [...TRANSACTIONS].sort((a, b) => {
    const comparison = toComparableDate(a.date).localeCompare(toComparableDate(b.date))
    return sortDirection === 'asc' ? comparison : -comparison
  })

  const columns: Column<TransactionRow>[] = [
    { key: 'date', header: 'Date', width: '7.5rem', sortable: true, render: (row) => row.date },
    { key: 'partenaire', header: 'Partenaire', width: '1fr', render: (row) => row.partenaire },
    { key: 'montant', header: 'Montant', width: '8.125rem', align: 'right', render: (row) => row.montant },
    {
      key: 'etat',
      header: 'État',
      width: '8.125rem',
      render: (row) => <span className={['font-medium', ETAT_CLASSES[row.etat]].join(' ')}>{row.etat}</span>,
    },
  ]

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-[56.25rem] flex-col gap-16 px-12 py-16">
        <header className="flex flex-col gap-3">
          <span className="font-marianne text-[0.8125rem] tracking-[0.1em] text-copper">SECTION 06</span>
          <h1 className="font-marianne text-[2.5rem] font-bold leading-[1.1] tracking-[-0.02em] text-blue-deep">
            Composants
          </h1>
          <p className="font-marianne max-w-[37.5rem] text-base text-slate">
            Aperçu des composants d'interface de TicketTout, construits d'après la charte graphique.
          </p>
        </header>

        <Section title="Boutons">
          <div className="flex flex-wrap items-center gap-5">
            <Button variant="primary">Générer mon QR code</Button>
            <Button variant="secondary">Exporter la période</Button>
            <Button variant="tertiary">Voir le détail</Button>
            <Button variant="destructive">Refuser le dossier</Button>
            <Button variant="primary" disabled>
              Indisponible
            </Button>
          </div>
        </Section>

        <Section title="Champs de saisie">
          <div className="grid grid-cols-2 gap-8">
            <Input
              label="Montant de la transaction"
              defaultValue="48,50"
              helperText="En euros, deux décimales."
            />
            <Input
              label="Numéro SIRET"
              defaultValue="812 4"
              error="Erreur : le SIRET doit comporter 14 chiffres."
            />
          </div>
        </Section>

        <Section title="Badges d'état">
          <div className="flex flex-wrap gap-3">
            <Badge variant="success">Validée</Badge>
            <Badge variant="warning">En attente</Badge>
            <Badge variant="danger">Refusée</Badge>
            <Badge variant="info">Agréé</Badge>
            <Badge variant="neutral">Suspendu</Badge>
          </div>
        </Section>

        <Section title="Navigation d'espace">
          <div className="flex flex-col gap-6">
            <SpaceNav
              variant="tabs"
              activeKey={tab}
              onChange={setTab}
              items={[
                { key: 'carte', label: 'Ma carte' },
                { key: 'historique', label: 'Historique' },
                { key: 'partenaires', label: 'Partenaires' },
              ]}
            />
            <div className="border border-line">
              <SpaceNav
                variant="bottom"
                activeKey={bottomTab}
                onChange={setBottomTab}
                items={[
                  { key: 'carte', label: 'Ma carte' },
                  { key: 'payer', label: 'Payer' },
                  { key: 'historique', label: 'Historique' },
                  { key: 'partenaires', label: 'Partenaires' },
                ]}
              />
            </div>
          </div>
        </Section>

        <Section title="Tableau de données">
          <DataTable
            columns={columns}
            data={sortedTransactions}
            rowKey={(row) => row.date + row.partenaire}
            sortKey="date"
            sortDirection={sortDirection}
            onSort={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
          />
        </Section>
      </div>
    </div>
  )
}

export default Home
