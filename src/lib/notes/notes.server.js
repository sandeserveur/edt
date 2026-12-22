import db from '#lib/server/db.js'

const colonnes = table => db.prepare('SELECT name FROM pragma_table_info(?)').all(table).map(c => c.name)
const aMigrer = table => {
  const liste = colonnes(table)
  return liste.length > 0 && !liste.includes('periode')
}

function periodeExistante() {
  const synchro = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'notes_synchro'").get()
  return (synchro && db.prepare('SELECT periode FROM notes_synchro WHERE id = 1').get()?.periode) || 'Semestre 7'
}

const migration = ['notes_ue', 'notes_matieres', 'notes'].filter(aMigrer)
const periodeMigree = migration.length ? periodeExistante() : null

db.transaction(() => {
  if (migration.includes('notes_ue')) db.exec('ALTER TABLE notes_ue RENAME TO notes_ue_ancienne')
  if (migration.includes('notes_matieres')) db.exec('ALTER TABLE notes_matieres RENAME TO notes_matieres_ancienne')
  db.exec(`CREATE TABLE IF NOT EXISTS notes_periodes (
    libelle TEXT PRIMARY KEY,
    ordre INTEGER NOT NULL
  )`)
  db.exec(`CREATE TABLE IF NOT EXISTS notes_ue (
    periode TEXT NOT NULL,
    libelle TEXT NOT NULL,
    coefficient REAL NOT NULL,
    ects REAL NOT NULL,
    ordre INTEGER NOT NULL,
    PRIMARY KEY (periode, libelle)
  )`)
  db.exec(`CREATE TABLE IF NOT EXISTS notes_matieres (
    periode TEXT NOT NULL,
    libelle TEXT NOT NULL,
    ue TEXT NOT NULL,
    coefficient REAL NOT NULL,
    moyenne_bulletin REAL,
    details_bulletin TEXT,
    PRIMARY KEY (periode, libelle)
  )`)
  db.exec(`CREATE TABLE IF NOT EXISTS notes_bulletins (
    periode TEXT PRIMARY KEY,
    general TEXT NOT NULL
  )`)
  db.exec(`CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    periode TEXT NOT NULL DEFAULT '',
    matiere TEXT NOT NULL,
    cle_pronote TEXT UNIQUE,
    libelle TEXT NOT NULL DEFAULT '',
    note REAL NOT NULL,
    bareme REAL NOT NULL,
    coefficient REAL NOT NULL,
    ajoutee_le INTEGER NOT NULL
  )`)
  if (!periodeMigree) return
  db.prepare('INSERT OR IGNORE INTO notes_periodes VALUES (?, 0)').run(periodeMigree)
  if (migration.includes('notes_ue')) {
    db.prepare('INSERT INTO notes_ue SELECT ?, libelle, coefficient, ects, ordre FROM notes_ue_ancienne').run(periodeMigree)
    db.exec('DROP TABLE notes_ue_ancienne')
  }
  if (migration.includes('notes_matieres')) {
    db.prepare('INSERT INTO notes_matieres (periode, libelle, ue, coefficient) SELECT ?, libelle, ue, coefficient FROM notes_matieres_ancienne').run(periodeMigree)
    db.exec('DROP TABLE notes_matieres_ancienne')
  }
  if (migration.includes('notes')) {
    db.exec("ALTER TABLE notes ADD COLUMN periode TEXT NOT NULL DEFAULT ''")
    db.prepare("UPDATE notes SET periode = ?, cle_pronote = CASE WHEN cle_pronote IS NULL THEN NULL ELSE ? || '|' || cle_pronote END")
      .run(periodeMigree, periodeMigree)
  }
})()
if (!colonnes('notes_matieres').includes('moyenne_bulletin')) db.exec('ALTER TABLE notes_matieres ADD COLUMN moyenne_bulletin REAL')
if (!colonnes('notes_matieres').includes('details_bulletin')) db.exec('ALTER TABLE notes_matieres ADD COLUMN details_bulletin TEXT')
db.exec('CREATE INDEX IF NOT EXISTS notes_ajoutee_le ON notes (ajoutee_le)')

function clesPronote(notes) {
  const occurrences = new Map()
  return notes.map(n => {
    const base = `${n.periode}|${n.matiere}|${n.note}|${n.bareme}|${n.coefficient}`
    const rang = (occurrences.get(base) ?? 0) + 1
    occurrences.set(base, rang)
    return { ...n, cle: `${base}|${rang}` }
  })
}

export function remplacerReleves(releves) {
  const periodes = releves.map(r => r.periode)
  const marques = periodes.map(() => '?').join(', ')
  const anciennes = new Set(
    db.prepare(`SELECT cle_pronote FROM notes WHERE cle_pronote IS NOT NULL AND periode IN (${marques})`).all(...periodes).map(l => l.cle_pronote)
  )
  const actuelles = clesPronote(releves.flatMap(r => r.notes))
  const nouvelles = actuelles.filter(n => !anciennes.has(n.cle))
  const maintenant = Date.now()
  db.transaction(() => {
    const periode = db.prepare('INSERT INTO notes_periodes VALUES (?, ?) ON CONFLICT(libelle) DO UPDATE SET ordre = excluded.ordre')
    const ue = db.prepare('INSERT INTO notes_ue VALUES (@periode, @libelle, @coefficient, @ects, @ordre)')
    const matiere = db.prepare(
      `INSERT OR REPLACE INTO notes_matieres (periode, libelle, ue, coefficient, moyenne_bulletin, details_bulletin)
       VALUES (@periode, @libelle, @ue, @coefficient, @moyenneBulletin, @detailsBulletin)`
    )
    const bulletinsPrecedents = db.prepare('SELECT libelle, moyenne_bulletin, details_bulletin FROM notes_matieres WHERE periode = ?')
    const general = db.prepare('INSERT OR REPLACE INTO notes_bulletins VALUES (?, ?)')
    const sansGeneral = db.prepare('DELETE FROM notes_bulletins WHERE periode = ?')
    for (const r of releves) {
      const precedents = new Map(bulletinsPrecedents.all(r.periode).map(m => [m.libelle, m]))
      periode.run(r.periode, r.ordre)
      db.prepare('DELETE FROM notes_ue WHERE periode = ?').run(r.periode)
      db.prepare('DELETE FROM notes_matieres WHERE periode = ?').run(r.periode)
      for (const u of r.ues) ue.run(u)
      for (const m of r.matieres) {
        const details = r.bulletin ? r.bulletin.matieres.get(m.libelle) : null
        const precedent = precedents.get(m.libelle)
        matiere.run({
          ...m,
          moyenneBulletin: r.bulletin ? (details?.moyenne ?? null) : (precedent?.moyenne_bulletin ?? null),
          detailsBulletin: r.bulletin ? (details ? JSON.stringify(details) : null) : (precedent?.details_bulletin ?? null)
        })
      }
      if (r.bulletin?.general) general.run(r.periode, JSON.stringify(r.bulletin.general))
      else if (r.bulletin) sansGeneral.run(r.periode)
    }
    const gardees = new Set(actuelles.map(n => n.cle))
    const supprimer = db.prepare('DELETE FROM notes WHERE cle_pronote = ?')
    for (const cle of anciennes) if (!gardees.has(cle)) supprimer.run(cle)
    const inserer = db.prepare('INSERT INTO notes (periode, matiere, cle_pronote, note, bareme, coefficient, ajoutee_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    for (const n of nouvelles) inserer.run(n.periode, n.matiere, n.cle, n.note, n.bareme, n.coefficient, maintenant)
  })()
  return nouvelles
}

export function lireNotes() {
  return {
    periodes: db.prepare('SELECT libelle FROM notes_periodes ORDER BY ordre, libelle').all().map(p => p.libelle),
    ues: db.prepare('SELECT * FROM notes_ue ORDER BY ordre, libelle').all(),
    matieres: db.prepare('SELECT * FROM notes_matieres ORDER BY libelle').all().map(({ moyenne_bulletin, details_bulletin, ...m }) => ({
      ...m,
      moyenneBulletin: moyenne_bulletin,
      bulletin: details_bulletin ? JSON.parse(details_bulletin) : null
    })),
    generaux: Object.fromEntries(db.prepare('SELECT periode, general FROM notes_bulletins').all().map(g => [g.periode, JSON.parse(g.general)])),
    notes: db.prepare('SELECT * FROM notes ORDER BY ajoutee_le, id').all().map(n => ({
      id: n.id,
      periode: n.periode,
      matiere: n.matiere,
      libelle: n.libelle,
      note: n.note,
      bareme: n.bareme,
      coefficient: n.coefficient,
      manuelle: n.cle_pronote === null
    }))
  }
}

export function matiereExiste(libelle, periode) {
  if (periode === undefined) return Boolean(db.prepare('SELECT 1 FROM notes_matieres WHERE libelle = ?').get(libelle))
  return Boolean(db.prepare('SELECT 1 FROM notes_matieres WHERE libelle = ? AND periode = ?').get(libelle, periode))
}

export function ajouterNoteManuelle({ periode, matiere, libelle, note, bareme, coefficient }) {
  db.prepare('INSERT INTO notes (periode, matiere, libelle, note, bareme, coefficient, ajoutee_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(periode, matiere, libelle, note, bareme, coefficient, Date.now())
}

export function supprimerNoteManuelle(id) {
  db.prepare('DELETE FROM notes WHERE id = ? AND cle_pronote IS NULL').run(id)
}
