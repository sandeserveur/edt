import { json } from '@sveltejs/kit'
import { listerCoursAvecEvenements } from '#lib/evenements/evenements.server.js'
import { afficherMatiere } from '#lib/reglages/matieres.server.js'
import { ajouterPartielCours, ajouterPartielPerso, resoudrePartiels } from '#lib/partiels/partiels.server.js'
import { NATURES } from '#lib/partiels/natures.js'
import { lireCorps } from '#lib/server/corps.js'

export function GET() {
  return json(resoudrePartiels(listerCoursAvecEvenements()).map(p => ({ ...p, ...afficherMatiere(p.matiere) })))
}

export async function POST({ request }) {
  const { uid, perso, nature = 'partiel' } = await lireCorps(request)
  if (!(nature in NATURES)) return new Response('Nature invalide', { status: 400 })
  if (uid) {
    const cours = listerCoursAvecEvenements().find(c => c.uid === uid)
    if (!cours) return new Response('Cours introuvable', { status: 404 })
    ajouterPartielCours(cours, nature)
  } else {
    if (!Number.isFinite(perso?.debut) || !Number.isFinite(perso?.fin) || !perso.matiere) return new Response('Épreuve incomplète', { status: 400 })
    if (perso.fin <= perso.debut) return new Response('La fin doit être après le début', { status: 400 })
    ajouterPartielPerso(perso, nature)
  }
  return new Response(null, { status: 204 })
}
