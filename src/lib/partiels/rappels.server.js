import db from '$lib/server/db.js'
import { listerCoursAvecEvenements } from '$lib/evenements/evenements.server.js'
import { ajouterJours, debutJour } from '$lib/edt/dates.js'
import { notifier } from '$lib/notifications/ntfy.server.js'
import { formaterHeureSeule, formaterJourHeure } from '$lib/notifications/format.server.js'
import { afficherMatiere } from '$lib/reglages/matieres.server.js'
import { NATURES } from './natures.js'
import { resoudrePartiels } from './partiels.server.js'

db.exec('CREATE TABLE IF NOT EXISTS rappels_envoyes (cle TEXT PRIMARY KEY, envoye_le INTEGER NOT NULL)')

const RAPPELS = [
  { jours: 7, quand: 'dans une semaine', priorite: 3 },
  { jours: 1, quand: 'demain', priorite: 4 }
]
const HEURE_RAPPEL = 18
const JOUR_MS = 86400000

function seuil(debutEpreuve, jours) {
  const date = ajouterJours(debutJour(debutEpreuve), -jours)
  date.setHours(HEURE_RAPPEL)
  return date.getTime()
}

export async function envoyerRappels() {
  const maintenant = Date.now()
  const dejaEnvoye = db.prepare('SELECT 1 FROM rappels_envoyes WHERE cle = ?')
  const noter = db.prepare('INSERT INTO rappels_envoyes (cle, envoye_le) VALUES (?, ?)')
  for (const epreuve of resoudrePartiels(listerCoursAvecEvenements()).filter(p => p.debut > maintenant)) {
    for (const rappel of RAPPELS) {
      const debutRappel = seuil(epreuve.debut, rappel.jours)
      if (maintenant < debutRappel || maintenant >= debutRappel + JOUR_MS) continue
      const cle = `${epreuve.uid}|${epreuve.debut}|${rappel.jours}`
      if (dejaEnvoye.get(cle)) continue
      noter.run(cle, maintenant)
      await notifier({
        titre: `${NATURES[epreuve.nature].libelle} ${rappel.quand} : ${afficherMatiere(epreuve.matiere).matiereAffichee}`,
        message: `${formaterJourHeure(epreuve.debut)}–${formaterHeureSeule(epreuve.fin)}${epreuve.salle ? ` · ${epreuve.salle}` : ''}`,
        priorite: rappel.priorite,
        tags: ['pencil'],
        chemin: '/partiels'
      })
    }
  }
}
