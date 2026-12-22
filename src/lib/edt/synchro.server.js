import db from '#lib/server/db.js'
import { recupererCours } from '#lib/sources/ade/recuperer.js'
import { lireReglages } from '#lib/reglages/reglages.server.js'
import { detecterChangements } from '#lib/changements/changements.server.js'
import { notifierChangements } from '#lib/changements/notifications.server.js'
import { listerCours, remplacerCours } from './cours.server.js'

db.exec('CREATE TABLE IF NOT EXISTS synchro (id INTEGER PRIMARY KEY CHECK (id = 1), derniere_maj INTEGER, erreur TEXT)')
db.exec('INSERT OR IGNORE INTO synchro (id) VALUES (1)')

const JOUR = 86400000
let synchroEnCours = null

function dateIso(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 10)
}

async function recuperer() {
  const { numero_etudiant, jours_avant, jours_apres, fenetre_changements_jours } = lireReglages()
  if (!numero_etudiant) throw new Error('Numéro étudiant non renseigné')
  const maintenant = Date.now()
  const derniereDate = dateIso(maintenant + jours_apres * JOUR)
  const cours = await recupererCours(numero_etudiant, dateIso(maintenant - jours_avant * JOUR), derniereDate)
  const anciens = listerCours()
  if (!cours.length && anciens.length) throw new Error('ADE a renvoyé un calendrier vide, ancien emploi du temps conservé')
  const limite = Math.min(maintenant + fenetre_changements_jours * JOUR, new Date(`${derniereDate}T00:00`).getTime())
  const changements = db.transaction(() => {
    const detectes = anciens.length ? detecterChangements(anciens, cours, maintenant, limite) : []
    remplacerCours(cours)
    return detectes
  })()
  db.prepare('UPDATE synchro SET derniere_maj = ?, erreur = NULL WHERE id = 1').run(maintenant)
  await notifierChangements(changements)
}

export async function synchroniser() {
  synchroEnCours ??= recuperer()
    .catch(e => db.prepare('UPDATE synchro SET erreur = ? WHERE id = 1').run(e.message))
    .finally(() => { synchroEnCours = null })
  await synchroEnCours
}

export function etat() {
  const { derniere_maj, erreur } = db.prepare('SELECT derniere_maj, erreur FROM synchro WHERE id = 1').get()
  return { cours: listerCours(), derniereMaj: derniere_maj, erreur }
}
