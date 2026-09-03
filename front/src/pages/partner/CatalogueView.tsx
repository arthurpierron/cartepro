import { useMemo, useState } from 'react'
import { Chip } from '../../components/chip'
import { DataTable } from '../../components/datatable'
import { InfoBanner } from '../../components/infobanner'
import { Input } from '../../components/input'
import { ViewHeader } from '../../components/viewheader'
import { formatNombre } from '../../lib/format'
import { CATALOGUE_COLUMNS } from './columns'
import { CATALOGUE, PARTENAIRES_REFERENCES } from './mockData'

const TOUS_SECTEURS = 'Tous secteurs'

export function CatalogueView() {
  const [secteur, setSecteur] = useState(TOUS_SECTEURS)
  const [recherche, setRecherche] = useState('')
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
        title="Catalogue du réseau"
        subtitle={`${formatNombre(PARTENAIRES_REFERENCES)} partenaires référencés. Consultation seule.`}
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
        Le catalogue est fourni à titre indicatif : seul un partenaire agréé peut accepter un paiement TicketTout.
      </InfoBanner>
    </>
  )
}
