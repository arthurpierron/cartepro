import { useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { Amount } from '../../components/amount'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { downloadCsv } from '../../lib/csv'
import { formatEuros } from '../../lib/format'
import { cashOut } from '../../api/partner'
import { ApiError } from '../../api/client'
import { TRANSACTION_COLUMNS } from './columns'
import { TRANSACTIONS } from './mockData'
import type { CashOutResult } from '../../api/partner'

type CashInState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: CashOutResult; amount: number }
  | { status: 'error'; message: string }

export function EncaisserView() {
  const [transactions] = useState(TRANSACTIONS)
  const [amount, setAmount] = useState('')
  const [qrToken, setQrToken] = useState('')
  const [confirmationOpen, setConfirmationOpen] = useState(false)
  const [cashInState, setCashInState] = useState<CashInState>({ status: 'idle' })

  const enteredAmount = Number(amount.replace(',', '.'))
  const amountValid = Number.isFinite(enteredAmount) && enteredAmount > 0
  const tokenValid = qrToken.trim().length > 0

  async function processCashIn() {
    setConfirmationOpen(false)
    setCashInState({ status: 'loading' })
    try {
      const result = await cashOut(qrToken.trim(), Math.round(enteredAmount * 100))
      setCashInState({ status: 'success', result, amount: enteredAmount })
      setAmount('')
      setQrToken('')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "L'encaissement n'a pas pu être enregistré."
      setCashInState({ status: 'error', message })
    }
  }

  function exportPeriod() {
    downloadCsv(
      'transactions-aout-2026.csv',
      ['Référence', 'Date', 'Salarié', 'Montant (€)', 'État'],
      transactions.map((t) => [t.reference, t.date, t.employee, t.amount.toFixed(2).replace('.', ','), t.status]),
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_21.25rem]">
        <aside className="flex flex-col gap-5 border border-line bg-white p-6 lg:order-2">
          <span className="font-sans text-xl font-bold text-blue-deep">Encaisser un paiement</span>

          <Input
            label="Montant"
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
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
              disabled={!amountValid || !tokenValid || cashInState.status === 'loading'}
              onClick={() => setConfirmationOpen(true)}
            >
              {cashInState.status === 'loading' ? 'Encaissement…' : 'Encaisser'}
            </Button>
          </div>

          {cashInState.status === 'success' && (
            <div className="flex flex-col gap-1 border border-success bg-success-light p-4">
              <span className="font-sans text-sm font-medium text-success">Encaissement réussi</span>
              <div className="flex items-baseline gap-2">
                <span className="font-sans text-lg font-bold text-blue-deep tabular-nums">
                  {formatEuros(cashInState.amount)}
                </span>
                <span className="text-[0.6875rem] font-bold tracking-[0.04em] text-warning uppercase">Simulation</span>
              </div>
              <span className="font-serif text-[0.8125rem] text-slate">Référence : {cashInState.result.id}</span>
            </div>
          )}

          {cashInState.status === 'error' && (
            <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">
              {cashInState.message}
            </div>
          )}
        </aside>

        <div className="flex flex-col gap-4 lg:order-1">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <span className="font-sans text-[1.75rem] font-bold text-blue-deep">Transactions reçues</span>
            <Button variant="secondary" size="sm" onClick={exportPeriod}>
              Exporter la période
            </Button>
          </div>
          <span className="font-serif text-[0.9375rem] text-slate">
            Historique de démonstration — aucune route ne permet encore à un partenaire de relire ses encaissements réels.
          </span>
          <DataTable columns={TRANSACTION_COLUMNS} data={transactions} rowKey={(t) => t.reference} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmationOpen}
        title="Encaisser la transaction"
        description="Le débit est exécuté immédiatement sur le solde du salarié, sans confirmation de sa part."
        confirmLabel="Encaisser"
        confirmVariant="primary"
        onConfirm={processCashIn}
        onCancel={() => setConfirmationOpen(false)}
      >
        <div className="font-sans flex flex-col gap-2 border border-line bg-paper p-4 text-[0.9375rem]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate">Montant</span>
            <Amount className="justify-end">
              <span className="text-[1.3125rem] font-bold text-blue-deep tabular-nums">
                {amountValid ? formatEuros(enteredAmount) : '—'}
              </span>
            </Amount>
          </div>
        </div>
      </ConfirmDialog>
    </>
  )
}
