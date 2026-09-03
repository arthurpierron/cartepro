const euroFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export function formatEuros(value: number) {
  return euroFormatter.format(value)
}

const numberFormatter = new Intl.NumberFormat('fr-FR')

export function formatNombre(value: number) {
  return numberFormatter.format(value)
}
