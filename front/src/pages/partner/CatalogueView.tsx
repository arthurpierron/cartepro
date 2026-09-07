import { useEffect, useMemo, useState } from 'react'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { CATALOGUE_COLUMNS, fetchCatalog } from '../../lib/catalog'
import type { CatalogEntry } from '../../lib/catalog'
import { ApiError } from '../../api/client'

const ALL_SECTORS = 'Tous secteurs'

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; catalog: CatalogEntry[] }
  | { status: 'error'; message: string }

export function CatalogueView() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [sector, setSector] = useState(ALL_SECTORS)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchCatalog()
      .then((catalog) => setLoadingState({ status: 'ready', catalog }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Le catalogue n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [])

  const catalog = useMemo(() => (loadingState.status === 'ready' ? loadingState.catalog : []), [loadingState])

  const sectors = useMemo(() => [ALL_SECTORS, ...new Set(catalog.map((p) => p.secteur))], [catalog])

  const results = useMemo(() => {
    const query = search.trim().toLowerCase()
    return catalog.filter(
      (p) =>
        (sector === ALL_SECTORS || p.secteur === sector) &&
        (query === '' || p.nom.toLowerCase().includes(query) || p.commune.toLowerCase().includes(query)),
    )
  }, [catalog, sector, search])

  if (loadingState.status === 'loading') {
    return <div className="font-spectral p-8 text-center text-base text-slate">Chargement du catalogue…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-spectral border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  return (
    <>
      <ViewHeader
        title="Catalogue du réseau"
        subtitle={`${results.length} partenaire(s) référencé(s). Consultation seule.`}
        action={
          <Input
            label="Rechercher un partenaire ou une commune"
            hideLabel
            placeholder="Rechercher un partenaire, une commune"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-[22.5rem]"
          />
        }
      />

      <div className="flex flex-wrap gap-2">
        {sectors.map((s) => (
          <Chip key={s} active={s === sector} onClick={() => setSector(s)}>
            {s}
          </Chip>
        ))}
      </div>

      {results.length > 0 ? (
        <DataTable columns={CATALOGUE_COLUMNS} data={results} rowKey={(p) => p.nom} />
      ) : (
        <div className="font-spectral border border-line bg-white p-8 text-center text-base text-slate">
          Aucun partenaire ne correspond à cette recherche.
        </div>
      )}

      <InfoBanner>
        Le catalogue est fourni à titre indicatif : seul un partenaire agréé peut accepter un paiement TicketTout.
      </InfoBanner>
    </>
  )
}
