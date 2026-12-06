import { json } from '@sveltejs/kit'
import { bilanNotes } from '$lib/notes/bilan.server.js'
import { etatNotes } from '$lib/notes/synchro.server.js'

export function GET() {
  return json({ ...etatNotes(), ...bilanNotes() })
}
