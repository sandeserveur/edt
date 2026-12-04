import { env } from '$env/dynamic/private'
import { DUREE_SESSION_S, creerSession, estBloque, noterEchec, verifierMotDePasse } from '$lib/auth/auth.server.js'

export async function POST({ request, cookies, getClientAddress }) {
  const ip = getClientAddress()
  if (estBloque(ip)) return new Response('Trop de tentatives, réessaie dans 15 minutes', { status: 429 })
  const { motDePasse } = await request.json()
  if (!verifierMotDePasse(motDePasse)) {
    noterEchec(ip)
    return new Response('Mot de passe incorrect', { status: 401 })
  }
  cookies.set('session', creerSession(), {
    path: '/',
    httpOnly: true,
    secure: env.COOKIE_SECURE !== 'false',
    sameSite: 'lax',
    maxAge: DUREE_SESSION_S
  })
  return new Response(null, { status: 204 })
}
