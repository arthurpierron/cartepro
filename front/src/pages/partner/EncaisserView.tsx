import { useEffect, useState } from 'react'
import { Button } from '../../components/button'
import { Input } from '../../components/input'
import { Amount } from '../../components/amount'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { QrScanner } from '../../components/qrscanner'
import { formatEuros } from '../../lib/format'
import { cashOut, downloadPartnerTransactionsCsv, fetchPartnerTransactions } from '../../api/partner'
import { ApiError } from '../../api/client'
import { TRANSACTION_COLUMNS } from './columns'
import type { CashOutResult } from '../../api/partner'
import type { PartnerTransaction } from './types'

type CashInState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: CashOutResult; amount: number }
  | { status: 'error'; message: string }

type TransactionsState =
  | { status: 'loading' }
  | { status: 'ready'; transactions: PartnerTransaction[]; total: number }
  | { status: 'error'; message: string }

export function EncaisserView() {
  const [transactionsState, setTransactionsState] = useState<TransactionsState>({ status: 'loading' })
  const [page, setPage] = useState(1)
  const [amount, setAmount] = useState('')
  const [qrToken, setQrToken] = useState('')
  const [scannerOpen, setScannerOpen] = useState(false)
  const [confirmationOpen, setConfirmationOpen] = useState(false)
  const [cashInState, setCashInState] = useState<CashInState>({ status: 'idle' })
  const [exportError, setExportError] = useState<string | null>(null)

  function loadTransactions(pageToLoad: number) {
    setTransactionsState({ status: 'loading' })
    fetchPartnerTransactions(pageToLoad)
      .then(({ transactions, total }) => setTransactionsState({ status: 'ready', transactions, total }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "L'historique n'a pas pu être chargé."
        setTransactionsState({ status: 'error', message })
      })
  }

  useEffect(() => loadTransactions(page), [page])

  const total = transactionsState.status === 'ready' ? transactionsState.total : 0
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
      setPage(1)
      loadTransactions(1)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "L'encaissement n'a pas pu être enregistré."
      setCashInState({ status: 'error', message })
    }
  }

  function exportHistory() {
    setExportError(null)
    downloadPartnerTransactionsCsv('transactions.csv').catch((err: unknown) => {
      setExportError(err instanceof ApiError ? err.message : "L'export n'a pas pu être généré.")
    })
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
              label="Jeton QR ou code du salarié"
              placeholder="Scannez le QR ou saisissez le code à 8 chiffres"
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              helperText="Scannez le QR affiché par le salarié, ou saisissez son code de secours à 8 chiffres."
            />
            <Button variant="secondary" size="sm" onClick={() => setScannerOpen(true)}>
              Scanner le QR code
            </Button>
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
            <Button variant="secondary" size="sm" onClick={exportHistory} disabled={transactionsState.status !== 'ready'}>
              Exporter l'historique
            </Button>
          </div>

          {exportError && (
            <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{exportError}</div>
          )}

          {transactionsState.status === 'loading' && (
            <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
              Chargement de l'historique…
            </div>
          )}

          {transactionsState.status === 'error' && (
            <div className="border border-danger bg-danger-light p-8 text-center font-serif text-base text-danger">
              {transactionsState.message}
            </div>
          )}

          {transactionsState.status === 'ready' &&
            (transactionsState.transactions.length > 0 ? (
              <DataTable
                columns={TRANSACTION_COLUMNS}
                data={transactionsState.transactions}
                pageSize={10}
                pagination={{ page, totalItems: total, onPageChange: setPage }}
                rowKey={(t) => t.reference}
              />
            ) : (
              <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
                Aucun encaissement pour le moment.
              </div>
            ))}
        </div>
      </div>

      <QrScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(text) => {
          setQrToken(text)
          setScannerOpen(false)
        }}
      />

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
