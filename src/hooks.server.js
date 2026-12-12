import { building } from '$app/environment'
import { sessionValide } from '$lib/auth/auth.server.js'
import { demarrerPlanificateur } from '$lib/server/planificateur.server.js'

const PUBLIQUES = ['/login', '/api/login', '/manifest.webmanifest', '/service-worker.js', '/apple-touch-icon.png']

export function init() {
  if (!building) demarrerPlanificateur()
}

export async function handle({ event, resolve }) {
  if (PUBLIQUES.includes(event.url.pathname) || event.url.pathname.startsWith('/icones/') || sessionValide(event.cookies.get('session'))) return resolve(event)
  if (event.url.pathname.startsWith('/api/')) return new Response('Non authentifié', { status: 401 })
  return new Response(null, { status: 303, headers: { location: '/login' } })
}
