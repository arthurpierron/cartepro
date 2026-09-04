import { useMemo, useState } from 'react'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { CATALOGUE, CATALOGUE_COLUMNS, PARTENAIRES_REFERENCES } from '../../lib/catalog'
import { formatNombre } from '../../lib/format'

const TOUS_SECTEURS = 'Tous secteurs'

export function PartenairesView() {
  const [secteur, setSecteur] = useState(TOUS_SECTEURS)
  const [recherche, setRecherche] = useState('')

  // Même réseau que « Catalogue du réseau » côté partenaire : les secteurs viennent des données.
  const secteurs = useMemo(() => [TOUS_SECTEURS, ...new Set(CATALOGUE.map((p) => p.secteur))], [])

  const resultats = useMemo(() => {
    const requete = recherche.trim().toLowerCase()
    return CATALOGUE.filter(
      (p) =>
        (secteur === TOUS_SECTEURS || p.secteur === secteur) &&
        (requete === '' || p.nom.toLowerCase().includes(requete) || p.commune.toLowerCase().includes(requete)),
    )
  }, [secteur, recherche])

  return (
    <>
      <ViewHeader
        title="Partenaires"
        subtitle={`${formatNombre(PARTENAIRES_REFERENCES)} partenaires référencés.`}
        action={
          <Input
            label="Rechercher un partenaire ou une commune"
            hideLabel
            placeholder="Rechercher un partenaire, une commune"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full sm:w-[22.5rem]"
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
        <div className="font-spectral border border-line bg-white p-8 text-center text-base text-slate">
          Aucun partenaire ne correspond à cette recherche.
        </div>
      )}

      <InfoBanner>
        Le crédit est utilisable exclusivement auprès des partenaires référencés dont l'état est « Agréé ».
      </InfoBanner>
    </>
  )
}
