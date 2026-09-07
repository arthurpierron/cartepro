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

export function Partners() {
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
        (query === '' || p.nom.toLowerCase().includes(query)),
    )
  }, [catalog, sector, search])

  if (loadingState.status === 'loading') {
    return <div className="font-spectral p-8 text-center text-base text-slate">Chargement des partenaires…</div>
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-spectral border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ViewHeader
        title="Partenaires"
        subtitle={`${results.length} partenaire(s) référencé(s).`}
        action={
          <Input
            placeholder="Rechercher un partenaire"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-90 overflow-hidden text-ellipsis text-nowrap"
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
        <div className="font-spectral border border-line p-8 text-center text-base text-slate">
          Aucun partenaire ne correspond à cette recherche.
        </div>
      )}

      <InfoBanner>
        Le crédit est utilisable exclusivement auprès des partenaires référencés.
        {/* dont l'état est « Agréé ». */}
      </InfoBanner>
    </div>
  )
}
