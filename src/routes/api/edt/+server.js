import { json } from '@sveltejs/kit'
import { etat } from '$lib/edt/synchro.server.js'
import { listerConges } from '$lib/edt/conges.server.js'
import { afficherMatiere, attribuerCouleurs } from '$lib/reglages/matieres.server.js'
import { resoudrePartiels } from '$lib/partiels/partiels.server.js'
import { changementsNonVus } from '$lib/changements/changements.server.js'
import { resoudreMemos } from '$lib/memos/memos.server.js'
import { avecEvenementsCours, listerOccurrences } from '$lib/evenements/evenements.server.js'

export function GET() {
  const { cours: ade, derniereMaj, erreur } = etat()
  attribuerCouleurs(ade.filter(c => !c.estEntreprise).map(c => c.matiere))
  const occurrences = listerOccurrences()
  const cours = avecEvenementsCours(ade, occurrences)
  const partiels = resoudrePartiels(cours)
  const partielParUid = new Map(partiels.map(p => [p.uid, { id: p.id, auto: p.auto, nature: p.nature }]))
  const changementParUid = new Map(changementsNonVus().map(c => [c.uid, c.type]))
  const memos = resoudreMemos(cours)
  const perso = occurrences.filter(o => o.evenement.genre === 'perso')
  const affiches = [...cours, ...partiels.filter(p => p.horsCours), ...perso].map(c => ({
    ...c,
    ...(c.evenement ? { matiereAffichee: c.titre, couleur: c.evenement.couleur } : afficherMatiere(c.matiere)),
    partiel: partielParUid.get(c.uid) ?? null,
    changement: changementParUid.get(c.uid) ?? null,
    memo: memos.get(c.uid) ?? ''
  }))
  return json({ derniereMaj, erreur, conges: listerConges(), cours: affiches })
}
