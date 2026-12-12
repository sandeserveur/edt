import db from '$lib/server/db.js'

db.exec(`CREATE TABLE IF NOT EXISTS notes_ue (
  libelle TEXT PRIMARY KEY,
  coefficient REAL NOT NULL,
  ects REAL NOT NULL,
  ordre INTEGER NOT NULL
)`)
db.exec(`CREATE TABLE IF NOT EXISTS notes_matieres (
  libelle TEXT PRIMARY KEY,
  ue TEXT NOT NULL,
  coefficient REAL NOT NULL
)`)
db.exec(`CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY,
  matiere TEXT NOT NULL,
  cle_pronote TEXT UNIQUE,
  libelle TEXT NOT NULL DEFAULT '',
  note REAL NOT NULL,
  bareme REAL NOT NULL,
  coefficient REAL NOT NULL,
  ajoutee_le INTEGER NOT NULL
)`)
db.exec('CREATE INDEX IF NOT EXISTS notes_ajoutee_le ON notes (ajoutee_le)')

function clesPronote(notes) {
  const occurrences = new Map()
  return notes.map(n => {
    const base = `${n.matiere}|${n.note}|${n.bareme}|${n.coefficient}`
    const rang = (occurrences.get(base) ?? 0) + 1
    occurrences.set(base, rang)
    return { ...n, cle: `${base}|${rang}` }
  })
}

export function remplacerReleve({ ues, matieres, notes }) {
  const anciennes = new Set(db.prepare('SELECT cle_pronote FROM notes WHERE cle_pronote IS NOT NULL').all().map(l => l.cle_pronote))
  const actuelles = clesPronote(notes)
  const nouvelles = actuelles.filter(n => !anciennes.has(n.cle))
  const maintenant = Date.now()
  db.transaction(() => {
    db.exec('DELETE FROM notes_ue')
    db.exec('DELETE FROM notes_matieres')
    const ue = db.prepare('INSERT INTO notes_ue VALUES (@libelle, @coefficient, @ects, @ordre)')
    for (const u of ues) ue.run(u)
    const matiere = db.prepare('INSERT INTO notes_matieres VALUES (@libelle, @ue, @coefficient)')
    for (const m of matieres) matiere.run(m)
    const gardees = new Set(actuelles.map(n => n.cle))
    const supprimer = db.prepare('DELETE FROM notes WHERE cle_pronote = ?')
    for (const cle of anciennes) if (!gardees.has(cle)) supprimer.run(cle)
    const inserer = db.prepare('INSERT INTO notes (matiere, cle_pronote, note, bareme, coefficient, ajoutee_le) VALUES (?, ?, ?, ?, ?, ?)')
    for (const n of nouvelles) inserer.run(n.matiere, n.cle, n.note, n.bareme, n.coefficient, maintenant)
  })()
  return nouvelles
}

export function lireNotes() {
  return {
    ues: db.prepare('SELECT * FROM notes_ue ORDER BY ordre, libelle').all(),
    matieres: db.prepare('SELECT * FROM notes_matieres ORDER BY libelle').all(),
    notes: db.prepare('SELECT * FROM notes ORDER BY ajoutee_le, id').all().map(n => ({
      id: n.id,
      matiere: n.matiere,
      libelle: n.libelle,
      note: n.note,
      bareme: n.bareme,
      coefficient: n.coefficient,
      manuelle: n.cle_pronote === null
    }))
  }
}

export function matiereExiste(libelle) {
  return Boolean(db.prepare('SELECT 1 FROM notes_matieres WHERE libelle = ?').get(libelle))
}

export function ajouterNoteManuelle({ matiere, libelle, note, bareme, coefficient }) {
  db.prepare('INSERT INTO notes (matiere, libelle, note, bareme, coefficient, ajoutee_le) VALUES (?, ?, ?, ?, ?, ?)')
    .run(matiere, libelle, note, bareme, coefficient, Date.now())
}

export function supprimerNoteManuelle(id) {
  db.prepare('DELETE FROM notes WHERE id = ? AND cle_pronote IS NULL').run(id)
}
