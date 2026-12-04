import db from '$lib/server/db.js'

db.exec('CREATE TABLE IF NOT EXISTS conges (date TEXT PRIMARY KEY)')

export function listerConges() {
  return db.prepare('SELECT date FROM conges ORDER BY date').all().map(l => l.date)
}

export function definirConge(date, actif) {
  if (actif) db.prepare('INSERT OR IGNORE INTO conges (date) VALUES (?)').run(date)
  else db.prepare('DELETE FROM conges WHERE date = ?').run(date)
}
