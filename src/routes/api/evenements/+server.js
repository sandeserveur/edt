import { json } from '@sveltejs/kit'
import { ajouterEvenement, valider } from '$lib/evenements/evenements.server.js'

export async function POST({ request }) {
  const { valeurs, erreur } = valider(await request.json())
  if (erreur) return new Response(erreur, { status: 400 })
  return json({ id: Number(ajouterEvenement(valeurs)) })
}
