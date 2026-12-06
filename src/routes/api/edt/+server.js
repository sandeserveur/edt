import { json } from '@sveltejs/kit'
import { etat } from '$lib/edt/synchro.server.js'
import { listerConges } from '$lib/edt/conges.server.js'
import { afficherMatiere, attribuerCouleurs } from '$lib/reglages/matieres.server.js'
import { resoudrePartiels } from '$lib/partiels/partiels.server.js'
import { changementsNonVus } from '$lib/changements/changements.server.js'
import { resoudreMemos } from '$lib/memos/memos.server.js'

export function GET() {
  const { cours, derniereMaj, erreur } = etat()
  attribuerCouleurs(cours.filter(c => !c.estEntreprise).map(c => c.matiere))
  const partiels = resoudrePartiels(cours)
  const partielParUid = new Map(partiels.map(p => [p.uid, { id: p.id, auto: p.auto, nature: p.nature }]))
  const changementParUid = new Map(changementsNonVus().map(c => [c.uid, c.type]))
  const memos = resoudreMemos(cours)
  const affiches = [...cours, ...partiels.filter(p => p.horsCours)].map(c => ({
    ...c,
    ...afficherMatiere(c.matiere),
    partiel: partielParUid.get(c.uid) ?? null,
    changement: changementParUid.get(c.uid) ?? null,
    memo: memos.get(c.uid) ?? ''
  }))
  return json({ derniereMaj, erreur, conges: listerConges(), cours: affiches })
}
