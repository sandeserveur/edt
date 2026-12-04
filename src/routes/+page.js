import { charger } from '$lib/charger.js'

export async function load({ fetch, depends }) {
  depends('app:edt')
  const [donnees, reglages] = await Promise.all([charger(fetch, '/api/edt'), charger(fetch, '/api/reglages')])
  return { donnees, reglages }
}
