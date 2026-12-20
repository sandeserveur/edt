import { listerCoursAvecEvenements } from '#lib/evenements/evenements.server.js'
import { ecrireMemo } from '#lib/memos/memos.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function PUT({ request }) {
  const { uid, texte } = await lireCorps(request)
  const cours = listerCoursAvecEvenements().find(c => c.uid === uid)
  if (!cours) return new Response('Cours introuvable', { status: 404 })
  ecrireMemo(cours, typeof texte === 'string' ? texte.trim() : '')
  return new Response(null, { status: 204 })
}
