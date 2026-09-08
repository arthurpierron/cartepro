const euroFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export function formatEuros(value: number) {
  return euroFormatter.format(value)
}

/** Prefixes "−" for a debit (payment at a partner), "+" for a credit (top-up, refund). */
export function formatSignedAmount(value: number, type: 'credit' | 'debit') {
  return `${type === 'debit' ? '−' : '+'} ${formatEuros(value)}`
}

const numberFormatter = new Intl.NumberFormat('fr-FR')

export function formatNumber(value: number) {
  return numberFormatter.format(value)
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR')

export function formatDateFr(date: Date) {
  return dateFormatter.format(date)
}

/** Groups a SIREN into 3-digit chunks ("452118034" -> "452 118 034"), whatever the input format. */
export function formatSiren(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 9)
    .replace(/(\d{3})(?=\d)/g, '$1 ')
}
