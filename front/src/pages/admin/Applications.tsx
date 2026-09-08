import { useEffect, useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Chip } from '../../components/chip'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { employerAffiliationRequestColumns, fullApplicationColumns } from './columns'
import { FULL_APPLICATIONS } from './mockData'
import type { AffiliationStatus, ApplicationStatus, EmployerAffiliationRequest } from './types'
import { approveEmployeeAffiliation, fetchEmployeeAffiliations, rejectEmployeeAffiliation } from '../../api/admin'
import { ApiError } from '../../api/client'

const APPLICATION_STATUS_FILTERS: { key: ApplicationStatus; label: string }[] = [
  { key: 'pending', label: 'À instruire' },
  { key: 'approved', label: 'Agréées' },
  { key: 'rejected', label: 'Refusées' },
]

const AFFILIATION_STATUS_FILTERS: { key: AffiliationStatus; label: string }[] = [
  { key: 'pending', label: 'En attente' },
  { key: 'approved', label: 'Acceptées' },
  { key: 'rejected', label: 'Refusées' },
]

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; affiliationRequests: EmployerAffiliationRequest[] }
  | { status: 'error'; message: string }

export function Applications() {
  const [applications, setApplications] = useState(FULL_APPLICATIONS)
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [actionError, setActionError] = useState<string | null>(null)

  const [affiliationFilter, setAffiliationFilter] = useState<AffiliationStatus>('pending')
  const [applicationFilter, setApplicationFilter] = useState<ApplicationStatus>('pending')
  const rejection = useConfirmAction<string>()
  const affiliationRejection = useConfirmAction<string>()

  useEffect(() => {
    fetchEmployeeAffiliations()
      .then((affiliationRequests) => setLoadingState({ status: 'ready', affiliationRequests }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les demandes de rattachement n'ont pas pu être chargées."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  const affiliationRequests = loadingState.status === 'ready' ? loadingState.affiliationRequests : []
  const applicationBeingRejected = applications.find((a) => a.siret === rejection.pendingId) ?? null
  const affiliationRequestBeingRejected = affiliationRequests.find((a) => a.id === affiliationRejection.pendingId) ?? null
  const filteredApplications = applications.filter((a) => a.status === applicationFilter)

  const filteredAffiliationRequests = affiliationRequests.filter((a) => a.status === affiliationFilter)

  function approve(siret: string) {
    setApplications((prev) => prev.map((a) => (a.siret === siret ? { ...a, status: 'approved' } : a)))
  }

  function approveAffiliation(id: string) {
    setActionError(null)
    approveEmployeeAffiliation(id)
      .then(() => {
        setLoadingState((prev) =>
          prev.status === 'ready'
            ? { status: 'ready', affiliationRequests: prev.affiliationRequests.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)) }
            : prev,
        )
      })
      .catch((err: unknown) => {
        setActionError(err instanceof ApiError ? err.message : "Le rattachement n'a pas pu être accepté.")
      })
  }

  function confirmAffiliationRejection() {
    affiliationRejection.confirm((id, reason) => {
      setActionError(null)
      rejectEmployeeAffiliation(id, reason)
        .then(() => {
          setLoadingState((prev) =>
            prev.status === 'ready'
              ? {
                  status: 'ready',
                  affiliationRequests: prev.affiliationRequests.map((a) =>
                    a.id === id ? { ...a, status: 'rejected', rejectionReason: reason } : a,
                  ),
                }
              : prev,
          )
        })
        .catch((err: unknown) => {
          setActionError(err instanceof ApiError ? err.message : "Le refus n'a pas pu être enregistré.")
        })
    })
  }

  function confirmRejection() {
    rejection.confirm((siret, reason) => {
      setApplications((prev) => prev.map((a) => (a.siret === siret ? { ...a, status: 'rejected', rejectionReason: reason } : a)))
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <ViewHeader
          title="Demandes d'agrément"
          subtitle={`${applications.filter((a) => a.status === 'pending').length} partenaire(s) en attente d'instruction.`}
          action={
            <div className="flex gap-2">
              {APPLICATION_STATUS_FILTERS.map(({ key, label }) => (
                <Chip key={key} active={key === applicationFilter} onClick={() => setApplicationFilter(key)}>
                  {label} · {applications.filter((a) => a.status === key).length}
                </Chip>
              ))}
            </div>
          }
        />
        {filteredApplications.length > 0 ? (
          <DataTable
            columns={fullApplicationColumns({ onApprove: approve, onRequestRejection: rejection.request })}
            data={filteredApplications}
            rowKey={(a) => a.siret}
          />
        ) : (
          <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
            Aucun dossier dans cette catégorie.
          </div>
        )}
        <InfoBanner>
          Un refus ouvre un écran de confirmation où le motif est obligatoire : il est notifié au demandeur et conservé au
          dossier.
        </InfoBanner>
      </div>
      <div className="flex flex-col gap-4">
        <ViewHeader
          title="Demandes de rattachement"
          subtitle={`${affiliationRequests.filter((a) => a.status === 'pending').length} salarié(s) en attente de décision.`}
          action={
            <div className="flex flex-wrap gap-2">
              {AFFILIATION_STATUS_FILTERS.map(({ key, label }) => (
                <Chip key={key} active={key === affiliationFilter} onClick={() => setAffiliationFilter(key)}>
                  {label} · {affiliationRequests.filter((a) => a.status === key).length}
                </Chip>
              ))}
            </div>
          }
        />

        {actionError && (
          <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{actionError}</div>
        )}

        {loadingState.status === 'loading' && (
          <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
            Chargement des demandes…
          </div>
        )}

        {loadingState.status === 'error' && (
          <div className="border border-danger bg-danger-light p-8 text-center font-serif text-base text-danger">
            {loadingState.message}
          </div>
        )}

        {loadingState.status === 'ready' &&
          (filteredAffiliationRequests.length > 0 ? (
            <DataTable
              columns={employerAffiliationRequestColumns({ onApprove: approveAffiliation, onRequestRejection: affiliationRejection.request })}
              data={filteredAffiliationRequests}
              rowKey={(a) => a.id}
            />
          ) : (
            <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
              Aucune demande dans cette catégorie.
            </div>
          ))}
        <InfoBanner>
          Un employeur hors réseau n'a pas d'espace propre pour se prononcer : c'est ici que l'admin accepte ou
          refuse, à sa place, le rattachement d'un salarié.
        </InfoBanner>
      </div>

      <ConfirmDialog
        open={rejection.isOpen}
        title={applicationBeingRejected ? `Refuser le dossier de ${applicationBeingRejected.name}` : ''}
        description="Cette action est notifiée au demandeur et conservée dans le journal des actions. Elle est irréversible."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!rejection.reason.trim()}
        onConfirm={confirmRejection}
        onCancel={rejection.cancel}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : pièces manquantes, secteur non éligible…"
          value={rejection.reason}
          onChange={(e) => rejection.setReason(e.target.value)}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={affiliationRejection.isOpen}
        title={affiliationRequestBeingRejected ? `Refuser le rattachement de ${affiliationRequestBeingRejected.employeeName}` : ''}
        description="Le salarié n'est pas rattaché à l'effectif de cet employeur. Il peut retenter une demande."
        confirmLabel="Confirmer le refus"
        confirmDisabled={!affiliationRejection.reason.trim()}
        onConfirm={confirmAffiliationRejection}
        onCancel={affiliationRejection.cancel}
      >
        <Input
          label="Motif du refus"
          placeholder="Ex. : ne fait pas partie des effectifs déclarés…"
          value={affiliationRejection.reason}
          onChange={(e) => affiliationRejection.setReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  )
}
