import { listerCoursAvecEvenements } from '$lib/evenements/evenements.server.js'
import { resoudrePartiels } from '$lib/partiels/partiels.server.js'
import { afficherMatiere } from '$lib/reglages/matieres.server.js'
import { lireNotes } from './notes.server.js'
import { lierEpreuves } from './epreuves.server.js'
import { calculerMoyennes } from './moyennes.js'

export function bilanNotes() {
  const donnees = lireNotes()
  const maintenant = Date.now()
  const aVenir = resoudrePartiels(listerCoursAvecEvenements())
    .filter(p => p.fin >= maintenant)
    .map(p => ({ ...p, ...afficherMatiere(p.matiere) }))
  const epreuves = lierEpreuves(aVenir, donnees.matieres)
  const { ues, epreuves: objectifs } = calculerMoyennes(donnees, epreuves)
  const objectifParUid = new Map(objectifs.map(o => [o.uid, o]))
  return {
    ues,
    matieres: donnees.matieres.map(m => m.libelle),
    epreuves: epreuves.map(e => ({ ...e, ...objectifParUid.get(e.uid) }))
  }
}
