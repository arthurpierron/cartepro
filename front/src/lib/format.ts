const euroFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export function formatEuros(value: number) {
  return euroFormatter.format(value)
}

/** Préfixe « − » pour un débit (paiement chez un partenaire), « + » pour un crédit (abondement, retour d'argent). */
export function formatMontantSigne(value: number, type: 'credit' | 'debit') {
  return `${type === 'debit' ? '−' : '+'} ${formatEuros(value)}`
}

const numberFormatter = new Intl.NumberFormat('fr-FR')

export function formatNombre(value: number) {
  return numberFormatter.format(value)
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR')

export function formatDateFr(date: Date) {
  return dateFormatter.format(date)
}

/** Regroupe un SIREN en paquets de 3 chiffres ("452118034" -> "452 118 034"), quel que soit le format saisi. */
export function formatSiren(saisie: string) {
  return saisie
    .replace(/\D/g, '')
    .slice(0, 9)
    .replace(/(\d{3})(?=\d)/g, '$1 ')
}
