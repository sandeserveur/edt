import { supprimerSession } from '$lib/auth/auth.server.js'

export function POST({ cookies }) {
  supprimerSession(cookies.get('session'))
  cookies.delete('session', { path: '/' })
  return new Response(null, { status: 204 })
}
