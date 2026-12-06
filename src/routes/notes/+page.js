import { charger } from '$lib/charger.js'

export async function load({ fetch, depends }) {
  depends('app:notes')
  return { releve: await charger(fetch, '/api/notes') }
}
