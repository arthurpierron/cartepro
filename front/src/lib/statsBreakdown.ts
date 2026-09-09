import { formatDateFr } from './format'
import type { Bracket, Period } from '../pages/partner/types'

/** Libellés du sélecteur de période — partagé entre le dashboard admin et
 * le dashboard partenaire (les deux appellent GET .../stats?period=). */
export const PERIODS: { key: Period; label: string }[] = [
  { key: 'month', label: 'Mois' },
  { key: 'quarter', label: 'Trimestre' },
  { key: 'year', label: 'Année' },
]

/** Une ligne du `breakdown` renvoyé par GET /admin/stats et GET /partner/stats. */
export interface StatsBreakdownBucket {
  from: string
  to: string
  totalCents: number
  count: number
}

/** mois → semaines, trimestre → mois, année → trimestres — même règle que
 * back/src/services/transaction.service.ts (breakdownGranularity), pour
 * afficher un intitulé cohérent avec les buckets réellement renvoyés. Les
 * valeurs restent en français : ce sont des mots affichés à l'écran
 * ("Détail par semaine"...), pas l'identifiant de période envoyé à l'API. */
const GRANULARITY_BY_PERIOD: Record<Period, string> = {
  month: 'semaine',
  quarter: 'mois',
  year: 'trimestre',
}

const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]
const MONTHS_FR_SHORT = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
]

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** Numéro de semaine ISO 8601 (lundi 00:00), pour matcher date_trunc('week', ...) côté back. */
function isoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
}

/** `to` est exclusif (borne du bucket suivant) : le dernier jour affiché est `to` moins un jour. */
function lastInclusiveDay(toIso: string): Date {
  return new Date(new Date(toIso).getTime() - 24 * 60 * 60 * 1000)
}

function bracketLabel(fromIso: string, granularity: string): string {
  const from = new Date(fromIso)
  if (granularity === 'semaine') return `S${isoWeekNumber(from)}`
  if (granularity === 'mois') return capitalize(MONTHS_FR_SHORT[from.getUTCMonth()])
  return `T${Math.floor(from.getUTCMonth() / 3) + 1}`
}

function bracketPeriod(fromIso: string, toIso: string, granularity: string): string {
  const from = new Date(fromIso)
  const last = lastInclusiveDay(toIso)
  if (granularity === 'semaine') {
    return `${from.getUTCDate()} ${MONTHS_FR_SHORT[from.getUTCMonth()]} — ${last.getUTCDate()} ${MONTHS_FR_SHORT[last.getUTCMonth()]}`
  }
  if (granularity === 'mois') {
    return `1ᵉʳ — ${last.getUTCDate()} ${MONTHS_FR[from.getUTCMonth()]}`
  }
  return `${capitalize(MONTHS_FR[from.getUTCMonth()])} — ${MONTHS_FR[last.getUTCMonth()]}`
}

export function granularityLabel(period: Period): string {
  return GRANULARITY_BY_PERIOD[period]
}

export function toBrackets(breakdown: StatsBreakdownBucket[], period: Period): Bracket[] {
  const granularity = granularityLabel(period)
  return breakdown.map((bucket) => ({
    label: bracketLabel(bucket.from, granularity),
    period: bracketPeriod(bucket.from, bucket.to, granularity),
    count: bucket.count,
    amount: bucket.totalCents / 100,
  }))
}

/** "Période du 01/08/2026 au 31/08/2026" — `to` (exclusif) est ramené au dernier jour inclus. */
export function periodRangeLabel(fromIso: string, toIso: string): string {
  return `Période du ${formatDateFr(new Date(fromIso))} au ${formatDateFr(lastInclusiveDay(toIso))}`
}
