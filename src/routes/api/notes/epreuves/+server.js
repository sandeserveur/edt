import { matiereExiste } from '#lib/notes/notes.server.js'
import { reglerEpreuve } from '#lib/notes/epreuves.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function PUT({ request }) {
  const { uid, matiere, coefficient } = await lireCorps(request)
  if (typeof uid !== 'string' || !uid) return new Response('Épreuve inconnue', { status: 400 })
  if (matiere && !matiereExiste(matiere)) return new Response('Matière inconnue', { status: 400 })
  if (!Number.isFinite(coefficient) || coefficient <= 0) return new Response('Coefficient invalide', { status: 400 })
  reglerEpreuve(uid, { matiere, coefficient })
  return new Response(null, { status: 204 })
}
