import { definirConge } from '$lib/edt/conges.server.js'

export async function PUT({ request }) {
  const { date, conge } = await request.json()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response('Date invalide', { status: 400 })
  definirConge(date, Boolean(conge))
  return new Response(null, { status: 204 })
}
