import type {
  Etablissement,
  PartenaireCatalogue,
  Periode,
  PartnerView,
  StatsPeriode,
  Transaction,
  UtilisateurHabilite,
} from './types'

export const ETABLISSEMENT: Etablissement = {
  raisonSociale: 'Boulangerie Vasseur',
  siret: '812 456 789 00021',
  adresse: '24 rue Paul Bert, 69003 Lyon',
  secteur: 'Alimentation générale',
  iban: 'FR76 3000 4008 2800 0123 4567 890',
  courriel: 'contact@boulangerie-vasseur.fr',
}

export const UTILISATEURS_HABILITES: UtilisateurHabilite[] = [
  { id: 'u-1', nom: 'C. Vasseur', role: 'Gérant' },
  { id: 'u-2', nom: 'M. Doré', role: 'Caisse' },
]

export const ROLES_HABILITATION = ['Gérant', 'Caisse', 'Comptabilité']

export const AGREMENT = {
  etat: 'Agréé',
  delivreLe: '14/03/2025',
  renouvellementLe: '14/03/2027',
  referenceDossier: 'PA-2025-04412',
}

export const TRANSACTIONS: Transaction[] = [
  { reference: 'TX-20826-0412', date: '28/08/2026', salarie: 'M. Bertaud — Solaris SA', montant: 12.4, etat: 'Validée' },
  { reference: 'TX-20826-0411', date: '28/08/2026', salarie: 'Mme Kacem — Groupe Ferney', montant: 6.8, etat: 'Validée' },
  { reference: 'TX-20726-0408', date: '27/08/2026', salarie: 'M. Oury — Solaris SA', montant: 22.1, etat: 'En attente' },
  { reference: 'TX-20726-0407', date: '27/08/2026', salarie: 'Mme Leclou — Atelier Nord', montant: 9.5, etat: 'Refusée' },
  { reference: 'TX-20626-0403', date: '26/08/2026', salarie: 'M. Sadaoui — Solaris SA', montant: 18.5, etat: 'Validée' },
  { reference: 'TX-20626-0401', date: '26/08/2026', salarie: 'Mme Perrin — Cantine Part-Dieu', montant: 7.2, etat: 'En attente' },
  { reference: 'TX-20526-0396', date: '25/08/2026', salarie: 'M. Delahaye — Groupe Ferney', montant: 31.0, etat: 'Validée' },
  { reference: 'TX-20526-0394', date: '25/08/2026', salarie: 'Mme Nguyen — Atelier Nord', montant: 14.6, etat: 'En attente' },
  { reference: 'TX-20426-0388', date: '24/08/2026', salarie: 'M. Bertaud — Solaris SA', montant: 5.9, etat: 'Validée' },
]

export const PERIODES: { key: Periode; label: string }[] = [
  { key: 'mois', label: 'Mois' },
  { key: 'trimestre', label: 'Trimestre' },
  { key: 'annee', label: 'Année' },
]

export const STATS_PAR_PERIODE: Record<Periode, StatsPeriode> = {
  mois: {
    intitule: 'Période du 1ᵉʳ au 31 août 2026',
    montantRecu: 8412.5,
    evolution: '+ 6,2 % vs juillet',
    transactions: 213,
    rythme: '7 par jour en moyenne',
    panierMoyen: 39.5,
    verse: 7980.1,
    reste: 432.4,
    granularite: 'semaine',
    tranches: [
      { libelle: 'S31', periode: '28 juil. — 3 août', nb: 42, montant: 1640 },
      { libelle: 'S32', periode: '4 — 10 août', nb: 48, montant: 1890 },
      { libelle: 'S33', periode: '11 — 17 août', nb: 36, montant: 1410 },
      { libelle: 'S34', periode: '18 — 24 août', nb: 55, montant: 2180 },
      { libelle: 'S35', periode: '25 — 31 août', nb: 32, montant: 1292 },
    ],
  },
  trimestre: {
    intitule: 'Trimestre du 1ᵉʳ juin au 31 août 2026',
    montantRecu: 24180.3,
    evolution: '+ 4,1 % vs trimestre précédent',
    transactions: 611,
    rythme: '6,6 par jour en moyenne',
    panierMoyen: 39.6,
    verse: 23410.0,
    reste: 770.3,
    granularite: 'mois',
    tranches: [
      { libelle: 'Juin', periode: '1ᵉʳ — 30 juin', nb: 189, montant: 7460.9 },
      { libelle: 'Juil.', periode: '1ᵉʳ — 31 juillet', nb: 209, montant: 8306.9 },
      { libelle: 'Août', periode: '1ᵉʳ — 31 août', nb: 213, montant: 8412.5 },
    ],
  },
  annee: {
    intitule: 'Année 2026, arrêtée au 31 août',
    montantRecu: 61840.7,
    evolution: '+ 11,8 % vs 2025',
    transactions: 1587,
    rythme: '6,5 par jour en moyenne',
    panierMoyen: 38.9,
    verse: 60980.2,
    reste: 860.5,
    granularite: 'trimestre',
    tranches: [
      { libelle: 'T1', periode: 'Janvier — mars', nb: 468, montant: 17920.4 },
      { libelle: 'T2', periode: 'Avril — juin', nb: 508, montant: 19740.0 },
      { libelle: 'T3', periode: 'Juillet — août', nb: 422, montant: 16719.4 },
      { libelle: 'T4', periode: 'Septembre — décembre', nb: 189, montant: 7460.9 },
    ],
  },
}

export const PROCHAIN_VERSEMENT = { date: '5 sept.', cadence: 'Virement hebdomadaire' }

export const CATALOGUE: PartenaireCatalogue[] = [
  { nom: 'Restaurant Le Cadran', secteur: 'Restauration', commune: 'Lyon 3ᵉ', etat: 'Agréé' },
  { nom: 'Librairie du Pont', secteur: 'Culture', commune: 'Lyon 3ᵉ', etat: 'Agréé' },
  { nom: 'Traiteur Bellecour', secteur: 'Restauration', commune: 'Lyon 6ᵉ', etat: 'Agréé' },
  { nom: 'Cinéma Le Rialto', secteur: 'Culture et loisirs', commune: 'Villeurbanne', etat: 'En attente' },
  { nom: 'Presse Gambetta', secteur: 'Presse', commune: 'Lyon 7ᵉ', etat: 'Suspendu' },
  { nom: 'Cantine Part-Dieu', secteur: 'Restauration', commune: 'Lyon 3ᵉ', etat: 'Agréé' },
  { nom: 'Épicerie Chantelot', secteur: 'Alimentation générale', commune: 'Lyon 7ᵉ', etat: 'Agréé' },
  { nom: 'Pressing Vauban', secteur: 'Services à la personne', commune: 'Lyon 6ᵉ', etat: 'En attente' },
]

export const PARTENAIRES_REFERENCES = 12841

export const NAV_ITEMS: { key: PartnerView; label: string }[] = [
  { key: 'encaisser', label: 'Encaisser' },
  { key: 'tdb', label: 'Tableau de bord' },
  { key: 'compte', label: 'Mon compte' },
  { key: 'catalogue', label: 'Catalogue du réseau' },
]
