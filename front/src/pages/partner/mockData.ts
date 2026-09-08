import type { PartnerTransaction, PartnerView, Period, PeriodStats } from './types'

export const TRANSACTIONS: PartnerTransaction[] = [
  { reference: 'TX-20826-0412', date: '28/08/2026', employee: 'M. Bertaud — Solaris SA', amount: 12.4, status: 'Validée' },
  { reference: 'TX-20826-0411', date: '28/08/2026', employee: 'Mme Kacem — Groupe Ferney', amount: 6.8, status: 'Validée' },
  { reference: 'TX-20726-0408', date: '27/08/2026', employee: 'M. Oury — Solaris SA', amount: 22.1, status: 'En attente' },
  { reference: 'TX-20726-0407', date: '27/08/2026', employee: 'Mme Leclou — Atelier Nord', amount: 9.5, status: 'Refusée' },
  { reference: 'TX-20626-0403', date: '26/08/2026', employee: 'M. Sadaoui — Solaris SA', amount: 18.5, status: 'Validée' },
  { reference: 'TX-20626-0401', date: '26/08/2026', employee: 'Mme Perrin — Glaces Artisanales Corrèze', amount: 7.2, status: 'En attente' },
  { reference: 'TX-20526-0396', date: '25/08/2026', employee: 'M. Delahaye — Groupe Ferney', amount: 31.0, status: 'Validée' },
  { reference: 'TX-20526-0394', date: '25/08/2026', employee: 'Mme Nguyen — Atelier Nord', amount: 14.6, status: 'En attente' },
  { reference: 'TX-20426-0388', date: '24/08/2026', employee: 'M. Bertaud — Solaris SA', amount: 5.9, status: 'Validée' },
]

export const PERIODS: { key: Period; label: string }[] = [
  { key: 'month', label: 'Mois' },
  { key: 'quarter', label: 'Trimestre' },
  { key: 'year', label: 'Année' },
]

export const STATS_BY_PERIOD: Record<Period, PeriodStats> = {
  month: {
    title: 'Période du 1ᵉʳ au 31 août 2026',
    amountReceived: 8412.5,
    evolution: '+ 6,2 % vs juillet',
    transactions: 213,
    pace: '7 par jour en moyenne',
    averageBasket: 39.5,
    paidOut: 7980.1,
    remaining: 432.4,
    granularity: 'semaine',
    brackets: [
      { label: 'S31', period: '28 juil. — 3 août', count: 42, amount: 1640 },
      { label: 'S32', period: '4 — 10 août', count: 48, amount: 1890 },
      { label: 'S33', period: '11 — 17 août', count: 36, amount: 1410 },
      { label: 'S34', period: '18 — 24 août', count: 55, amount: 2180 },
      { label: 'S35', period: '25 — 31 août', count: 32, amount: 1292 },
    ],
  },
  quarter: {
    title: 'Trimestre du 1ᵉʳ juin au 31 août 2026',
    amountReceived: 24180.3,
    evolution: '+ 4,1 % vs trimestre précédent',
    transactions: 611,
    pace: '6,6 par jour en moyenne',
    averageBasket: 39.6,
    paidOut: 23410.0,
    remaining: 770.3,
    granularity: 'mois',
    brackets: [
      { label: 'Juin', period: '1ᵉʳ — 30 juin', count: 189, amount: 7460.9 },
      { label: 'Juil.', period: '1ᵉʳ — 31 juillet', count: 209, amount: 8306.9 },
      { label: 'Août', period: '1ᵉʳ — 31 août', count: 213, amount: 8412.5 },
    ],
  },
  year: {
    title: 'Année 2026, arrêtée au 31 août',
    amountReceived: 61840.7,
    evolution: '+ 11,8 % vs 2025',
    transactions: 1587,
    pace: '6,5 par jour en moyenne',
    averageBasket: 38.9,
    paidOut: 60980.2,
    remaining: 860.5,
    granularity: 'trimestre',
    brackets: [
      { label: 'T1', period: 'Janvier — mars', count: 468, amount: 17920.4 },
      { label: 'T2', period: 'Avril — juin', count: 508, amount: 19740.0 },
      { label: 'T3', period: 'Juillet — août', count: 422, amount: 16719.4 },
      { label: 'T4', period: 'Septembre — décembre', count: 189, amount: 7460.9 },
    ],
  },
}

export const NEXT_PAYOUT = { date: '5 sept.', cadence: 'Virement hebdomadaire' }

export const NAV_ITEMS: { key: PartnerView; label: string }[] = [
  { key: 'cashIn', label: 'Encaisser' },
  { key: 'dashboard', label: 'Tableau de bord' },
  { key: 'account', label: 'Mon compte' },
  { key: 'partners', label: 'Catalogue du réseau' },
]
