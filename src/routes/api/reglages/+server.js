import { json } from '@sveltejs/kit'
import { ecrireReglages, lireReglages } from '#lib/reglages/reglages.server.js'
import { lireCorps } from '#lib/server/corps.js'

export function GET() {
  return json(lireReglages())
}

export async function PUT({ request }) {
  ecrireReglages(await lireCorps(request))
  return json(lireReglages())
}
