import { useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { Amount } from '../../components/amount'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { KpiCard } from '../../components/kpicard'
import { downloadCsv } from '../../lib/csv'
import { formatEuros, formatNombre } from '../../lib/format'
import { cashOut } from '../../api/partner'
import { ApiError } from '../../api/client'
import { TRANSACTION_COLUMNS } from './columns'
import { PROCHAIN_VERSEMENT, STATS_PAR_PERIODE, TRANSACTIONS } from './mockData'
import type { CashOutResult } from '../../api/partner'

type EncaissementState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: CashOutResult; montant: number }
  | { status: 'error'; message: string }

export function EncaisserView() {
  const [transactions] = useState(TRANSACTIONS)
  const [montant, setMontant] = useState('')
  const [qrToken, setQrToken] = useState('')
  const [confirmationOuverte, setConfirmationOuverte] = useState(false)
  const [encaissement, setEncaissement] = useState<EncaissementState>({ status: 'idle' })

  const stats = STATS_PAR_PERIODE.mois
  const montantSaisi = Number(montant.replace(',', '.'))
  const montantValide = Number.isFinite(montantSaisi) && montantSaisi > 0
  const tokenValide = qrToken.trim().length > 0
  const aValider = transactions.filter((t) => t.etat === 'En attente').length

  async function encaisser() {
    setConfirmationOuverte(false)
    setEncaissement({ status: 'loading' })
    try {
      const result = await cashOut(qrToken.trim(), Math.round(montantSaisi * 100))
      setEncaissement({ status: 'success', result, montant: montantSaisi })
      setMontant('')
      setQrToken('')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "L'encaissement n'a pas pu être enregistré."
      setEncaissement({ status: 'error', message })
    }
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
            <span className="font-sans text-[1.75rem] font-bold text-blue-deep">Transactions reçues</span>
            <Button variant="secondary" size="sm" onClick={exporterPeriode}>
              Exporter la période
            </Button>
          </div>
          <span className="font-serif text-[0.9375rem] text-slate">
            Historique de démonstration — aucune route ne permet encore à un partenaire de relire ses encaissements réels.
          </span>
          <DataTable columns={TRANSACTION_COLUMNS} data={transactions} rowKey={(t) => t.reference} />
        </div>

        <aside className="flex flex-col gap-5 border border-line bg-white p-6">
          <span className="font-sans text-xl font-bold text-blue-deep">Encaisser un paiement</span>

          <Input
            label="Montant"
            inputMode="decimal"
            placeholder="0,00"
            value={montant}
            onChange={(e) => setMontant(e.target.value)}
            helperText="Le débit est immédiat et définitif dès validation du jeton."
          />

          <div className="flex flex-col gap-2">
            <Input
              label="Jeton QR du salarié"
              placeholder="Collez ici le code affiché sous le QR du salarié"
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              helperText="Pas encore de scanner caméra : le salarié vous transmet le code depuis son écran de paiement."
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <Button
              variant="primary"
              fullWidth
              disabled={!montantValide || !tokenValide || encaissement.status === 'loading'}
              onClick={() => setConfirmationOuverte(true)}
            >
              {encaissement.status === 'loading' ? 'Encaissement…' : 'Encaisser'}
            </Button>
          </div>

          {encaissement.status === 'success' && (
            <div className="flex flex-col gap-1 border border-success bg-success-light p-4">
              <span className="font-sans text-sm font-medium text-success">Encaissement réussi</span>
              <div className="flex items-baseline gap-2">
                <span className="font-sans text-lg font-bold text-blue-deep tabular-nums">
                  {formatEuros(encaissement.montant)}
                </span>
                <span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
              </div>
              <span className="font-serif text-[0.8125rem] text-slate">Référence : {encaissement.result.id}</span>
            </div>
          )}

          {encaissement.status === 'error' && (
            <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">
              {encaissement.message}
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmationOuverte}
        title="Encaisser la transaction"
        description="Le débit est exécuté immédiatement sur le solde du salarié, sans confirmation de sa part."
        confirmLabel="Encaisser"
        confirmVariant="primary"
        onConfirm={encaisser}
        onCancel={() => setConfirmationOuverte(false)}
      >
        <div className="font-sans flex flex-col gap-2 border border-line bg-paper p-4 text-[0.9375rem]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate">Montant</span>
            <Amount className="justify-end">
              <span className="text-[1.3125rem] font-bold text-blue-deep tabular-nums">
                {montantValide ? formatEuros(montantSaisi) : '—'}
              </span>
            </Amount>
          </div>
        </div>
      </ConfirmDialog>
    </>
  )
}
