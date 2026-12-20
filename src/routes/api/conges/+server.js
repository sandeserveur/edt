import { definirConge } from '#lib/edt/conges.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function PUT({ request }) {
  const { date, conge } = await lireCorps(request)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response('Date invalide', { status: 400 })
  definirConge(date, Boolean(conge))
  return new Response(null, { status: 204 })
}
