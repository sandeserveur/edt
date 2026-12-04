import { sessionValide } from '$lib/auth/auth.server.js'

const PUBLIQUES = ['/login', '/api/login']

export async function handle({ event, resolve }) {
  if (PUBLIQUES.includes(event.url.pathname) || sessionValide(event.cookies.get('session'))) return resolve(event)
  if (event.url.pathname.startsWith('/api/')) return new Response('Non authentifié', { status: 401 })
  return new Response(null, { status: 303, headers: { location: '/login' } })
}
