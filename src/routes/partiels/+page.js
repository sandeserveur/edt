import { charger } from '$lib/charger.js'

export async function load({ fetch, depends }) {
  depends('app:edt')
  const [partiels, edt] = await Promise.all([charger(fetch, '/api/partiels'), charger(fetch, '/api/edt')])
  return { partiels, cours: edt.cours }
}
