import { charger } from '$lib/charger.js'

export async function load({ fetch, depends }) {
  depends('app:changements')
  return { changements: await charger(fetch, '/api/changements') }
}
