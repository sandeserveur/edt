import { ajouterNoteManuelle, matiereExiste } from '#lib/notes/notes.server.js'
import { lireCorps } from '#lib/server/corps.js'

export async function POST({ request }) {
  const { periode, matiere, libelle = '', note, bareme, coefficient } = await lireCorps(request)
  if (typeof periode !== 'string' || !matiereExiste(matiere, periode)) return new Response('Matière inconnue', { status: 400 })
  if (![note, bareme, coefficient].every(Number.isFinite) || bareme <= 0 || coefficient < 0 || note < 0 || note > bareme) {
    return new Response('Note, barème ou coefficient invalide', { status: 400 })
  }
  ajouterNoteManuelle({ periode, matiere, libelle: String(libelle).trim(), note, bareme, coefficient })
  return new Response(null, { status: 204 })
}
