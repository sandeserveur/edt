import { json } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { DUREE_SESSION_S, LONGUEUR_MIN, creerSession, definirMotDePasse, estBloque, motDePasseDefini, noterEchec, verifierMotDePasse } from '$lib/auth/auth.server.js'

export function GET() {
  return json({ aDefinir: !motDePasseDefini(), longueurMin: LONGUEUR_MIN })
}

export async function POST({ request, cookies, getClientAddress }) {
  const ip = getClientAddress()
  if (estBloque(ip)) return new Response('Trop de tentatives, réessaie dans 15 minutes', { status: 429 })
  const { motDePasse } = await request.json()
  if (!motDePasseDefini()) {
    if (typeof motDePasse !== 'string' || motDePasse.length < LONGUEUR_MIN) return new Response(`Au moins ${LONGUEUR_MIN} caractères`, { status: 400 })
    definirMotDePasse(motDePasse)
  } else if (!verifierMotDePasse(motDePasse)) {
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
