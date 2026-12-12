import db from '$lib/server/db.js'

db.exec(`CREATE TABLE IF NOT EXISTS cours (
  uid TEXT PRIMARY KEY,
  debut INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  titre TEXT NOT NULL,
  type TEXT,
  matiere TEXT NOT NULL,
  salle TEXT NOT NULL,
  groupes TEXT NOT NULL,
  enseignants TEXT NOT NULL,
  est_entreprise INTEGER NOT NULL
)`)
db.exec('CREATE INDEX IF NOT EXISTS cours_debut ON cours (debut)')

export function listerCours() {
  return db.prepare('SELECT * FROM cours ORDER BY debut').all().map(c => ({
    uid: c.uid,
    debut: c.debut,
    fin: c.fin,
    titre: c.titre,
    type: c.type,
    matiere: c.matiere,
    salle: c.salle,
    groupes: JSON.parse(c.groupes),
    enseignants: JSON.parse(c.enseignants),
    estEntreprise: c.est_entreprise === 1
  }))
}

export function remplacerCours(cours) {
  const inserer = db.prepare(`INSERT OR REPLACE INTO cours VALUES (@uid, @debut, @fin, @titre, @type, @matiere, @salle, @groupes, @enseignants, @est_entreprise)`)
  db.transaction(() => {
    db.exec('DELETE FROM cours')
    for (const c of cours) {
      inserer.run({ ...c, groupes: JSON.stringify(c.groupes), enseignants: JSON.stringify(c.enseignants), est_entreprise: c.estEntreprise ? 1 : 0 })
    }
  })()
}
