import { charger } from '$lib/charger.js'

export async function load({ fetch }) {
  const [reglages, matieres] = await Promise.all([charger(fetch, '/api/reglages'), charger(fetch, '/api/matieres')])
  return { reglages, matieres }
}
