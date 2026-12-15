import db from '$lib/server/db.js'
import { recupererReleves } from '$lib/sources/pronote/recuperer.js'
import { notifier } from '$lib/notifications/ntfy.server.js'
import { lireNotes, remplacerReleves } from './notes.server.js'
import { moyennesParPeriode } from './bilan.server.js'
import { formaterNombre, nomMatiere } from './libelles.js'

db.exec('CREATE TABLE IF NOT EXISTS notes_synchro (id INTEGER PRIMARY KEY CHECK (id = 1), periode TEXT, derniere_maj INTEGER, erreur TEXT)')
db.exec('INSERT OR IGNORE INTO notes_synchro (id) VALUES (1)')

let synchroEnCours = null

async function notifierNouvelles(nouvelles) {
  const moyennes = new Map(moyennesParPeriode(lireNotes()).flatMap(p => p.ues.flatMap(u => u.matieres).map(m => [`${p.periode}|${m.libelle}`, m.moyenne])))
  for (const n of nouvelles) {
    const moyenne = moyennes.get(`${n.periode}|${n.matiere}`) ?? null
    await notifier({
      titre: `Nouvelle note : ${nomMatiere(n.matiere)}`,
      message: `${formaterNombre(n.note)}/${formaterNombre(n.bareme)} · coef ${formaterNombre(n.coefficient)}${moyenne === null ? '' : ` · moyenne de la matière ${formaterNombre(moyenne)}`}`,
      tags: ['memo'],
      chemin: '/notes'
    })
  }
}

async function recuperer() {
  const releves = await recupererReleves()
  const premierReleve = db.prepare('SELECT derniere_maj FROM notes_synchro WHERE id = 1').get().derniere_maj === null
  const nouvelles = remplacerReleves(releves)
  db.prepare('UPDATE notes_synchro SET periode = ?, derniere_maj = ?, erreur = NULL WHERE id = 1').run(releves.map(r => r.periode).join(', '), Date.now())
  if (!premierReleve) await notifierNouvelles(nouvelles)
}

export async function synchroniserNotes() {
  synchroEnCours ??= recuperer()
    .catch(e => db.prepare('UPDATE notes_synchro SET erreur = ? WHERE id = 1').run(e.message))
    .finally(() => { synchroEnCours = null })
  await synchroEnCours
}

export function etatNotes() {
  const { periode, derniere_maj, erreur } = db.prepare('SELECT periode, derniere_maj, erreur FROM notes_synchro WHERE id = 1').get()
  return { periode, derniereMaj: derniere_maj, erreur, enCours: synchroEnCours !== null }
}
