import { json } from '@sveltejs/kit'
import { ecrireReglages, lireReglages } from '$lib/reglages/reglages.server.js'

export function GET() {
  return json(lireReglages())
}

export async function PUT({ request }) {
  ecrireReglages(await request.json())
  return json(lireReglages())
}
