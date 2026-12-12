import { json } from '@sveltejs/kit'
import { listerCours } from '$lib/edt/cours.server.js'
import { listerMatieres, modifierMatiere } from '$lib/reglages/matieres.server.js'
import { validerMatiere } from '$lib/reglages/validation.js'

export function GET() {
  return json(listerMatieres(listerCours().filter(c => !c.estEntreprise).map(c => c.matiere)))
}

export async function PUT({ request }) {
  let corps
  try {
    corps = await request.json()
  } catch {
    return new Response('JSON invalide', { status: 400 })
  }
  try {
    modifierMatiere(validerMatiere(corps))
  } catch (e) {
    return new Response(e.message, { status: 400 })
  }
  return new Response(null, { status: 204 })
}
