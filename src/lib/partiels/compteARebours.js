import { debutJour } from '$lib/edt/dates.js'

export function compteARebours(timestamp) {
  const jours = Math.round((debutJour(timestamp) - debutJour(new Date())) / 86400000)
  if (jours === 0) return "aujourd'hui"
  if (jours === 1) return 'demain'
  return `dans ${jours} jours`
}
