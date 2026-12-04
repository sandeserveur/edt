import { json } from '@sveltejs/kit'
import { afficherMatiere } from '$lib/reglages/matieres.server.js'
import { listerChangements, toutMarquerVu } from '$lib/changements/changements.server.js'

export function GET() {
  return json(listerChangements().map(c => ({ ...c, ...afficherMatiere(c.matiere) })))
}

export function POST() {
  toutMarquerVu()
  return new Response(null, { status: 204 })
}
