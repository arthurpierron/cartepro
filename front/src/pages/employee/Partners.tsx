import { useMemo, useState } from 'react'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { CATALOGUE, CATALOGUE_COLUMNS, PARTENAIRES_REFERENCES } from '../../lib/catalog'
import { formatNombre } from '../../lib/format'

const TOUS_SECTEURS = 'Tous secteurs'

export function Partners() {
  const [secteur, setSecteur] = useState(TOUS_SECTEURS)
  const [search, setSearch] = useState('')

  // Même réseau que « Catalogue du réseau » côté partenaire : les secteurs viennent des données.
  const secteurs = useMemo(() => [TOUS_SECTEURS, ...new Set(CATALOGUE.map((p) => p.secteur))], [])

  const resultats = useMemo(() => {
    const requete = search.trim().toLowerCase()
    return CATALOGUE.filter(
      (p) =>
        (secteur === TOUS_SECTEURS || p.secteur === secteur) &&
        (requete === '' || p.nom.toLowerCase().includes(requete)),
    )
  }, [secteur, search])

  return (
    <div className="flex flex-col gap-6">
      <ViewHeader
        title="Partenaires"
        subtitle={`${formatNombre(PARTENAIRES_REFERENCES)} partenaire${PARTENAIRES_REFERENCES !== 1 ? 's' : ''} référencés${PARTENAIRES_REFERENCES === 0 ? '' : '.'}`}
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
        {secteurs.map((s) => (
          <Chip key={s} active={s === secteur} onClick={() => setSecteur(s)}>
            {s}
          </Chip>
        ))}
      </div>

      {resultats.length > 0 ? (
        <DataTable columns={CATALOGUE_COLUMNS} data={resultats} rowKey={(p) => p.nom} />
      ) : (
        <div className="font-spectral border border-line p-8 text-center text-base text-slate">
          Aucun partenaire ne correspond à cette recherche.
        </div>
      )}

      <InfoBanner>
        Le crédit est utilisable exclusivement auprès des partenaires référencés dont l'état est « Agréé ».
      </InfoBanner>
    </div>
  )
};
