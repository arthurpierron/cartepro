import { useEffect, useState } from 'react'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { CATALOG_COLUMNS, fetchCatalog } from '../../lib/catalog'
import type { CatalogEntry } from '../../lib/catalog'
import { fetchCategories } from '../../api/categories'
import { ApiError } from '../../api/client'

const ALL_SECTORS = 'Tous secteurs'

type LoadingState =
  | { status: 'loading' }
  | { status: 'ready'; catalog: CatalogEntry[]; total: number }
  | { status: 'error'; message: string }

export function CatalogueView() {
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'loading' })
  const [sectors, setSectors] = useState<string[]>([ALL_SECTORS])
  const [sector, setSector] = useState(ALL_SECTORS)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchCategories()
      .then((categories) => setSectors([ALL_SECTORS, ...categories.map((c) => c.nom)]))
      .catch(() => {
        // Filtre secondaire à l'affichage : une erreur ici n'empêche pas de consulter le catalogue.
      })
  }, [])

  useEffect(() => {
    setLoadingState({ status: 'loading' })
    fetchCatalog({ sector: sector === ALL_SECTORS ? undefined : sector, q: search.trim() || undefined }, page)
      .then(({ entries, total }) => setLoadingState({ status: 'ready', catalog: entries, total }))
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Le catalogue n'a pas pu être chargé."
        setLoadingState({ status: 'error', message })
      })
  }, [sector, search, page])

  const catalog = loadingState.status === 'ready' ? loadingState.catalog : []
  const total = loadingState.status === 'ready' ? loadingState.total : 0

  function selectSector(value: string) {
    setSector(value)
    setPage(1)
  }

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  if (loadingState.status === 'error') {
    return (
      <div className="font-serif border border-danger bg-danger-light p-8 text-center text-base text-danger">
        {loadingState.message}
      </div>
    )
  }

  return (
    <>
      <ViewHeader
        title="Catalogue du réseau"
        subtitle={`${total} partenaire(s) référencé(s). Consultation seule.`}
        action={
          <Input
            label="Rechercher un partenaire"
            hideLabel
            placeholder="Rechercher un partenaire"
            value={search}
            onChange={(e) => updateSearch(e.target.value)}
            className="w-full sm:w-[22.5rem]"
          />
        }
      />

      <div className="flex flex-wrap gap-2">
        {sectors.map((s) => (
          <Chip key={s} active={s === sector} onClick={() => selectSector(s)}>
            {s}
          </Chip>
        ))}
      </div>

      {loadingState.status === 'loading' && (
        <div className="font-serif p-8 text-center text-base text-slate">Chargement du catalogue…</div>
      )}

      {loadingState.status === 'ready' &&
        (catalog.length > 0 ? (
          <DataTable
            columns={CATALOG_COLUMNS}
            data={catalog}
            pageSize={10}
            pagination={{ page, totalItems: total, onPageChange: setPage }}
            rowKey={(p) => p.name}
          />
        ) : (
          <div className="font-serif border border-line bg-white p-8 text-center text-base text-slate">
            Aucun partenaire ne correspond à cette recherche.
          </div>
        ))}

      <InfoBanner>
        Le catalogue est fourni à titre indicatif : seul un partenaire agréé peut accepter un paiement CartePro.
      </InfoBanner>
    </>
  )
}
