import { charger } from '$lib/charger.js'

export async function load({ fetch, depends }) {
  depends('app:edt')
  depends('app:notes')
  const [partiels, edt, notes] = await Promise.all([charger(fetch, '/api/partiels'), charger(fetch, '/api/edt'), charger(fetch, '/api/notes')])
  return { partiels, cours: edt.cours.filter(c => c.evenement?.genre !== 'perso'), notes }
}
