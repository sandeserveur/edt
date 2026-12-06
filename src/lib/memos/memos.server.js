import db from '$lib/server/db.js'

db.exec(`CREATE TABLE IF NOT EXISTS memos (
  id INTEGER PRIMARY KEY,
  cours_uid TEXT NOT NULL UNIQUE,
  titre TEXT NOT NULL,
  debut INTEGER NOT NULL,
  texte TEXT NOT NULL
)`)

const memeJour = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export function resoudreMemos(cours) {
  const parUid = new Map(cours.map(c => [c.uid, c]))
  const majUid = db.prepare('UPDATE OR IGNORE memos SET cours_uid = ? WHERE id = ?')
  const memos = new Map()
  for (const m of db.prepare('SELECT * FROM memos').all()) {
    const lie = parUid.get(m.cours_uid) ?? cours.find(c => c.titre === m.titre && memeJour(c.debut, m.debut))
    if (!lie) continue
    if (lie.uid !== m.cours_uid) majUid.run(lie.uid, m.id)
    memos.set(lie.uid, m.texte)
  }
  return memos
}

export function ecrireMemo(c, texte) {
  if (!texte) {
    db.prepare('DELETE FROM memos WHERE cours_uid = ?').run(c.uid)
    return
  }
  db.prepare(`INSERT INTO memos (cours_uid, titre, debut, texte) VALUES (?, ?, ?, ?)
    ON CONFLICT(cours_uid) DO UPDATE SET titre = excluded.titre, debut = excluded.debut, texte = excluded.texte`)
    .run(c.uid, c.titre, c.debut, texte)
}
