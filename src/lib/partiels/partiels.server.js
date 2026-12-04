import db from '$lib/server/db.js'

db.exec(`CREATE TABLE IF NOT EXISTS partiels (
  id INTEGER PRIMARY KEY,
  cours_uid TEXT,
  titre TEXT NOT NULL,
  debut INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  matiere TEXT NOT NULL,
  salle TEXT NOT NULL,
  nature TEXT NOT NULL DEFAULT 'partiel'
)`)

if (!db.prepare('PRAGMA table_info(partiels)').all().some(c => c.name === 'nature')) {
  db.exec("ALTER TABLE partiels ADD COLUMN nature TEXT NOT NULL DEFAULT 'partiel'")
}

export const NATURES = ['partiel', 'qcm', 'oral']

const memeJour = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export function resoudrePartiels(cours) {
  const parUid = new Map(cours.map(c => [c.uid, c]))
  const majUid = db.prepare('UPDATE partiels SET cours_uid = ? WHERE id = ?')
  const liste = []
  for (const p of db.prepare('SELECT * FROM partiels').all()) {
    const lie = p.cours_uid && (parUid.get(p.cours_uid) ?? cours.find(c => c.titre === p.titre && memeJour(c.debut, p.debut)))
    if (lie) {
      if (lie.uid !== p.cours_uid) majUid.run(lie.uid, p.id)
      liste.push({ ...lie, id: p.id, nature: p.nature, auto: false, horsCours: false })
    } else {
      liste.push({
        uid: p.cours_uid ?? `partiel-${p.id}`,
        debut: p.debut,
        fin: p.fin,
        titre: p.titre,
        type: null,
        matiere: p.matiere,
        salle: p.salle,
        groupes: [],
        enseignants: [],
        estEntreprise: false,
        id: p.id,
        nature: p.nature,
        auto: false,
        horsCours: true
      })
    }
  }
  for (const c of cours) {
    if (c.type === 'DS' && !liste.some(p => p.uid === c.uid)) liste.push({ ...c, id: null, nature: 'partiel', auto: true, horsCours: false })
  }
  return liste.sort((a, b) => a.debut - b.debut)
}

export function ajouterPartielCours(c, nature) {
  db.prepare('INSERT INTO partiels (cours_uid, titre, debut, fin, matiere, salle, nature) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(c.uid, c.titre, c.debut, c.fin, c.matiere, c.salle, nature)
}

export function ajouterPartielPerso({ debut, fin, matiere, salle }, nature) {
  db.prepare('INSERT INTO partiels (cours_uid, titre, debut, fin, matiere, salle, nature) VALUES (NULL, ?, ?, ?, ?, ?, ?)')
    .run(matiere, debut, fin, matiere, salle ?? '', nature)
}

export function supprimerPartiel(id) {
  db.prepare('DELETE FROM partiels WHERE id = ?').run(id)
}
