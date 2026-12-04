import { marquerVu } from '$lib/changements/changements.server.js'

export function POST({ params }) {
  marquerVu(Number(params.id))
  return new Response(null, { status: 204 })
}
