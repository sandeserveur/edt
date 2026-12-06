import { synchroniserNotes } from '$lib/notes/synchro.server.js'

export async function POST() {
  await synchroniserNotes()
  return new Response(null, { status: 204 })
}
