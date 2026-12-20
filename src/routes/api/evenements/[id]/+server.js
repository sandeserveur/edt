import { modifierEvenement, supprimerEvenement, valider } from '#lib/evenements/evenements.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function PUT({ params, request }) {
  const { valeurs, erreur } = valider(await lireCorps(request))
  if (erreur) return new Response(erreur, { status: 400 })
  if (!modifierEvenement(Number(params.id), valeurs)) return new Response('Événement introuvable', { status: 404 })
  return new Response(null, { status: 204 })
}

export function DELETE({ params }) {
  supprimerEvenement(Number(params.id))
  return new Response(null, { status: 204 })
}
