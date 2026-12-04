import { supprimerPartiel } from '$lib/partiels/partiels.server.js'

export function DELETE({ params }) {
  supprimerPartiel(Number(params.id))
  return new Response(null, { status: 204 })
}
