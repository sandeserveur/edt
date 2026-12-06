import { supprimerNoteManuelle } from '$lib/notes/notes.server.js'

export function DELETE({ params }) {
  supprimerNoteManuelle(Number(params.id))
  return new Response(null, { status: 204 })
}
