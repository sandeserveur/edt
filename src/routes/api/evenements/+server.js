import { json } from '@sveltejs/kit'
import { ajouterEvenement, valider } from '#lib/evenements/evenements.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function POST({ request }) {
  const { valeurs, erreur } = valider(await lireCorps(request))
  if (erreur) return new Response(erreur, { status: 400 })
  return json({ id: Number(ajouterEvenement(valeurs)) })
}
