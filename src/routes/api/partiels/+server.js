import { json } from '@sveltejs/kit'
import { listerCours } from '$lib/edt/cours.server.js'
import { afficherMatiere } from '$lib/reglages/matieres.server.js'
import { NATURES, ajouterPartielCours, ajouterPartielPerso, resoudrePartiels } from '$lib/partiels/partiels.server.js'

export function GET() {
  return json(resoudrePartiels(listerCours()).map(p => ({ ...p, ...afficherMatiere(p.matiere) })))
}

export async function POST({ request }) {
  const { uid, perso, nature = 'partiel' } = await request.json()
  if (!NATURES.includes(nature)) return new Response('Nature invalide', { status: 400 })
  if (uid) {
    const cours = listerCours().find(c => c.uid === uid)
    if (!cours) return new Response('Cours introuvable', { status: 404 })
    ajouterPartielCours(cours, nature)
  } else {
    if (!Number.isFinite(perso?.debut) || !Number.isFinite(perso?.fin) || !perso.matiere) return new Response('Partiel incomplet', { status: 400 })
    ajouterPartielPerso(perso, nature)
  }
  return new Response(null, { status: 204 })
}
