import { synchroniser } from '$lib/edt/synchro.server.js'

export async function POST() {
  await synchroniser()
  return new Response(null, { status: 204 })
}
