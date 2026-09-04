import { useRef, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { Amount } from '../../components/amount'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { KpiCard } from '../../components/kpicard'
import { downloadCsv } from '../../lib/csv'
import { formatEuros, formatNombre } from '../../lib/format'
import { TRANSACTION_COLUMNS } from './columns'
import { PROCHAIN_VERSEMENT, STATS_PAR_PERIODE, TRANSACTIONS } from './mockData'
import type { Transaction } from './types'

const LONGUEUR_CODE = 8

function genererCodeSalarie() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: LONGUEUR_CODE }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
}

export function EncaisserView() {
  const [transactions, setTransactions] = useState(TRANSACTIONS)
  const [montant, setMontant] = useState('')
  const [code, setCode] = useState('')
  const [confirmationOuverte, setConfirmationOuverte] = useState(false)
  const compteur = useRef(0)

  const stats = STATS_PAR_PERIODE.mois
  const montantSaisi = Number(montant.replace(',', '.'))
  const montantValide = Number.isFinite(montantSaisi) && montantSaisi > 0
  const codeValide = code.trim().length === LONGUEUR_CODE
  const aValider = transactions.filter((t) => t.etat === 'En attente').length

  function enregistrerTransaction() {
    compteur.current += 1
    const nouvelle: Transaction = {
      reference: `TX-${new Date().getFullYear()}-${String(compteur.current).padStart(4, '0')}`,
      date: new Date().toLocaleDateString('fr-FR'),
      salarie: `Code ${code.trim().toUpperCase()}`,
      montant: montantSaisi,
      etat: 'En attente',
    }
    setTransactions((prev) => [nouvelle, ...prev])
    setMontant('')
    setCode('')
    setConfirmationOuverte(false)
  }

  function exporterPeriode() {
    downloadCsv(
      'transactions-aout-2026.csv',
      ['Référence', 'Date', 'Salarié', 'Montant (€)', 'État'],
      transactions.map((t) => [t.reference, t.date, t.salarie, t.montant.toFixed(2).replace('.', ','), t.etat]),
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">
        <KpiCard label="Reçu en août" value={formatEuros(stats.montantRecu)} caption={`${formatNombre(stats.transactions)} transactions`} monetary />
        <KpiCard label="À valider" value={String(aValider)} caption="Sous 48 heures" />
        <KpiCard label="Prochain versement" value={PROCHAIN_VERSEMENT.date} caption={PROCHAIN_VERSEMENT.cadence} />
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_21.25rem]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <span className="font-marianne text-[1.75rem] font-bold text-blue-deep">Transactions reçues</span>
            <Button variant="secondary" size="sm" onClick={exporterPeriode}>
              Exporter la période
            </Button>
          </div>
          <DataTable columns={TRANSACTION_COLUMNS} data={transactions} rowKey={(t) => t.reference} />
        </div>

        <aside className="flex flex-col gap-5 border border-line bg-white p-6">
          <span className="font-marianne text-xl font-bold text-blue-deep">Encaisser un paiement</span>

          <Input
            label="Montant"
            inputMode="decimal"
            placeholder="0,00"
            value={montant}
            onChange={(e) => setMontant(e.target.value)}
            helperText="Simulation — le montant est confirmé par le salarié avant débit."
          />

          <div className="flex flex-col gap-3">
            <Input
              label="Code salarié"
              placeholder="8 caractères"
              maxLength={LONGUEUR_CODE}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              error={code.length > 0 && !codeValide ? `Le code compte ${LONGUEUR_CODE} caractères.` : undefined}
            />
            <Button variant="secondary" fullWidth onClick={() => setCode(genererCodeSalarie())}>
              Scanner le QR code
            </Button>
            <span className="font-spectral text-[0.9375rem] leading-[1.5] text-slate">
              Ou saisir les 8 caractères affichés sur l'écran du salarié.
            </span>
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <Button variant="primary" fullWidth disabled={!montantValide || !codeValide} onClick={() => setConfirmationOuverte(true)}>
              Valider la transaction
            </Button>
            <span className="font-marianne text-center text-[0.8125rem] text-slate">
              Le salarié confirme sur son téléphone avant débit effectif.
            </span>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmationOuverte}
        title="Valider la transaction"
        description={
          <>
            La demande part sur le téléphone du salarié : le débit n'a lieu qu'après sa confirmation. La transaction reste
            « en attente » jusque-là.
          </>
        }
        confirmLabel="Envoyer au salarié"
        confirmVariant="primary"
        onConfirm={enregistrerTransaction}
        onCancel={() => setConfirmationOuverte(false)}
      >
        <div className="font-marianne flex flex-col gap-2 border border-line bg-paper p-4 text-[0.9375rem]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate">Montant</span>
            <Amount className="justify-end">
              <span className="text-[1.3125rem] font-bold text-blue-deep tabular-nums">
                {montantValide ? formatEuros(montantSaisi) : '—'}
              </span>
            </Amount>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate">Code salarié</span>
            <span className="font-medium text-ink tabular-nums">{code.trim().toUpperCase()}</span>
          </div>
        </div>
      </ConfirmDialog>
    </>
  )
}
