import { listerCoursAvecEvenements } from '#lib/evenements/evenements.server.js'
import { resoudrePartiels } from '#lib/partiels/partiels.server.js'
import { afficherMatiere } from '#lib/reglages/matieres.server.js'
import { lireNotes } from './notes.server.js'
import { lierEpreuves } from './epreuves.server.js'
import { calculerMoyennes } from './moyennes.js'

export function moyennesParPeriode(donnees, epreuves = []) {
  return donnees.periodes.map(periode => {
    const garder = liste => liste.filter(e => e.periode === periode)
    return { periode, ...calculerMoyennes({ ues: garder(donnees.ues), matieres: garder(donnees.matieres), notes: garder(donnees.notes) }, epreuves) }
  })
}

export function bilanNotes() {
  const donnees = lireNotes()
  const maintenant = Date.now()
  const aVenir = resoudrePartiels(listerCoursAvecEvenements())
    .filter(p => p.fin >= maintenant)
    .map(p => ({ ...p, ...afficherMatiere(p.matiere) }))
  const epreuves = lierEpreuves(aVenir, donnees.matieres)
  const parPeriode = moyennesParPeriode(donnees, epreuves)
  const objectifParUid = new Map(parPeriode.flatMap(p => p.epreuves).map(o => [o.uid, o]))
  return {
    periodes: parPeriode.map(p => ({ libelle: p.periode, ues: p.ues, general: donnees.generaux[p.periode] ?? null })),
    matieres: [...new Set(donnees.matieres.map(m => m.libelle))],
    epreuves: epreuves.map(e => ({ ...e, ...objectifParUid.get(e.uid) }))
  }
}
