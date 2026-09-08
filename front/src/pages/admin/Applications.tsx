import { useEffect, useState } from 'react'
import { Input } from '../../components/input'
import { DataTable } from '../../components/datatable'
import { ConfirmDialog } from '../../components/confirmdialog'
import { Chip } from '../../components/chip'
import { useConfirmAction } from '../../hooks/useConfirmAction'
import { InfoBanner } from '../../components/infobanner'
import { ViewHeader } from '../../components/viewheader'
import { employerAffiliationRequestColumns, fullApplicationColumns } from './columns'
import type { AffiliationStatus, ApplicationStatus, EmployerAffiliationRequest, FullApplication } from './types'
import {
  approveEmployeeAffiliation,
  approvePartnerApplication,
  fetchEmployeeAffiliations,
  fetchPartnerApplications,
  rejectEmployeeAffiliation,
  rejectPartnerApplication,
} from '../../api/admin'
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

type ApplicationLoadingState =
  | { status: 'loading' }
  | { status: 'ready'; applications: FullApplication[] }
  | { status: 'error'; message: string }

type AffiliationLoadingState =
  | { status: 'loading' }
  | { status: 'ready'; affiliationRequests: EmployerAffiliationRequest[] }
  | { status: 'error'; message: string }

export function Applications() {
  const [applicationLoadingState, setApplicationLoadingState] = useState<ApplicationLoadingState>({ status: 'loading' })
  const [affiliationLoadingState, setAffiliationLoadingState] = useState<AffiliationLoadingState>({ status: 'loading' })
  const [applicationActionError, setApplicationActionError] = useState<string | null>(null)
  const [affiliationActionError, setAffiliationActionError] = useState<string | null>(null)

  const [affiliationFilter, setAffiliationFilter] = useState<AffiliationStatus>('pending')
  const [applicationFilter, setApplicationFilter] = useState<ApplicationStatus>('pending')
  const approval = useConfirmAction<string>()
  const rejection = useConfirmAction<string>()
  const affiliationRejection = useConfirmAction<string>()

  useEffect(() => {
    fetchPartnerApplications()
      .then((applications) => setApplicationLoadingState({ status: 'ready', applications }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les demandes d'agrément n'ont pas pu être chargées."
        setApplicationLoadingState({ status: 'error', message })
      })
  }, [])

  useEffect(() => {
    fetchEmployeeAffiliations()
      .then((affiliationRequests) => setAffiliationLoadingState({ status: 'ready', affiliationRequests }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Les demandes de rattachement n'ont pas pu être chargées."
        setAffiliationLoadingState({ status: 'error', message })
      })
  }, [])

  const applications = applicationLoadingState.status === 'ready' ? applicationLoadingState.applications : []
  const affiliationRequests = affiliationLoadingState.status === 'ready' ? affiliationLoadingState.affiliationRequests : []
  const applicationBeingApproved = applications.find((a) => a.id === approval.pendingId) ?? null
  const applicationBeingRejected = applications.find((a) => a.id === rejection.pendingId) ?? null
  const affiliationRequestBeingRejected = affiliationRequests.find((a) => a.id === affiliationRejection.pendingId) ?? null
  const filteredApplications = applications.filter((a) => a.status === applicationFilter)

  const filteredAffiliationRequests = affiliationRequests.filter((a) => a.status === affiliationFilter)

  function patchApplication(id: string, patch: Partial<FullApplication>) {
    setApplicationLoadingState((prev) =>
      prev.status === 'ready'
        ? { status: 'ready', applications: prev.applications.map((a) => (a.id === id ? { ...a, ...patch } : a)) }
        : prev,
    )
  }

  function confirmApproval() {
    approval.confirm((id, reason) => {
      setApplicationActionError(null)
      approvePartnerApplication(id, reason)
        .then(() => patchApplication(id, { status: 'approved' }))
        .catch((err: unknown) => {
          setApplicationActionError(err instanceof ApiError ? err.message : "L'agrément n'a pas pu être enregistré.")
        })
    })
  }

  function confirmRejection() {
    rejection.confirm((id, reason) => {
      setApplicationActionError(null)
      rejectPartnerApplication(id, reason)
        .then(() => patchApplication(id, { status: 'rejected', rejectionReason: reason }))
        .catch((err: unknown) => {
          setApplicationActionError(err instanceof ApiError ? err.message : "Le refus n'a pas pu être enregistré.")
        })
    })
  }

  function approveAffiliation(id: string) {
    setAffiliationActionError(null)
    approveEmployeeAffiliation(id)
      .then(() => {
        setAffiliationLoadingState((prev) =>
          prev.status === 'ready'
            ? { status: 'ready', affiliationRequests: prev.affiliationRequests.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)) }
            : prev,
        )
      })
      .catch((err: unknown) => {
        setAffiliationActionError(err instanceof ApiError ? err.message : "Le rattachement n'a pas pu être accepté.")
      })
  }

  function confirmAffiliationRejection() {
    affiliationRejection.confirm((id, reason) => {
      setAffiliationActionError(null)
      rejectEmployeeAffiliation(id, reason)
        .then(() => {
          setAffiliationLoadingState((prev) =>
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
          setAffiliationActionError(err instanceof ApiError ? err.message : "Le refus n'a pas pu être enregistré.")
        })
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
        {applicationActionError && (
          <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{applicationActionError}</div>
        )}

        {applicationLoadingState.status === 'loading' && (
          <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
            Chargement des demandes…
          </div>
        )}

        {applicationLoadingState.status === 'error' && (
          <div className="border border-danger bg-danger-light p-8 text-center font-serif text-base text-danger">
            {applicationLoadingState.message}
          </div>
        )}

        {applicationLoadingState.status === 'ready' &&
          (filteredApplications.length > 0 ? (
            <DataTable
              columns={fullApplicationColumns({ onRequestApproval: approval.request, onRequestRejection: rejection.request })}
              data={filteredApplications}
              rowKey={(a) => a.id}
            />
          ) : (
            <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
              Aucun dossier dans cette catégorie.
            </div>
          ))}
        <InfoBanner>
          Agrément comme refus ouvrent un écran de confirmation où le motif est obligatoire : la décision est notifiée au
          demandeur et conservée au dossier.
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

        {affiliationActionError && (
          <div className="font-serif border border-danger bg-danger-light p-4 text-sm text-danger">{affiliationActionError}</div>
        )}

        {affiliationLoadingState.status === 'loading' && (
          <div className="border border-line bg-white p-8 text-center font-serif text-base text-slate">
            Chargement des demandes…
          </div>
        )}

        {affiliationLoadingState.status === 'error' && (
          <div className="border border-danger bg-danger-light p-8 text-center font-serif text-base text-danger">
            {affiliationLoadingState.message}
          </div>
        )}

        {affiliationLoadingState.status === 'ready' &&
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
        open={approval.isOpen}
        title={applicationBeingApproved ? `Agréer le dossier de ${applicationBeingApproved.name}` : ''}
        description="Cette décision est notifiée au demandeur et conservée dans le journal des actions."
        confirmLabel="Confirmer l'agrément"
        confirmDisabled={!approval.reason.trim()}
        onConfirm={confirmApproval}
        onCancel={approval.cancel}
      >
        <Input
          label="Motif de la décision"
          placeholder="Ex. : dossier complet, SIREN vérifié…"
          value={approval.reason}
          onChange={(e) => approval.setReason(e.target.value)}
        />
      </ConfirmDialog>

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
