import db from '#lib/server/db.js'
import { comparerCours } from './comparaison.js'

db.exec(`CREATE TABLE IF NOT EXISTS changements (
  id INTEGER PRIMARY KEY,
  detecte_le INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('nouveau', 'annule', 'deplace', 'salle')),
  cours_uid TEXT NOT NULL,
  titre TEXT NOT NULL,
  matiere TEXT NOT NULL,
  avant TEXT,
  apres TEXT,
  vu INTEGER NOT NULL DEFAULT 0
)`)
db.exec('CREATE INDEX IF NOT EXISTS changements_vu ON changements (vu, detecte_le)')

const JOUR = 86400000
const GARDE_VUS_JOURS = 14

export function purgerChangements(maintenant) {
  return db.prepare(`DELETE FROM changements
    WHERE max(coalesce(json_extract(avant, '$.fin'), 0), coalesce(json_extract(apres, '$.fin'), 0)) < ?
       OR (vu = 1 AND detecte_le < ?)`).run(maintenant - JOUR, maintenant - GARDE_VUS_JOURS * JOUR).changes
}

const resume = c => ({ debut: c.debut, fin: c.fin, salle: c.salle })

export function detecterChangements(anciens, nouveaux, maintenant, limite) {
  purgerChangements(maintenant)
  const detectes = comparerCours(anciens, nouveaux, maintenant, limite)
  const inserer = db.prepare('INSERT INTO changements (detecte_le, type, cours_uid, titre, matiere, avant, apres) VALUES (?, ?, ?, ?, ?, ?, ?)')
  db.transaction(() => {
    for (const { type, cours, avant, apres } of detectes) {
      inserer.run(maintenant, type, cours.uid, cours.titre, cours.matiere, avant && JSON.stringify(resume(avant)), apres && JSON.stringify(resume(apres)))
    }
  })()
  return detectes
}

function lire(l) {
  return { id: l.id, detecteLe: l.detecte_le, type: l.type, uid: l.cours_uid, titre: l.titre, matiere: l.matiere, avant: JSON.parse(l.avant), apres: JSON.parse(l.apres), vu: l.vu === 1 }
}

export function listerChangements() {
  purgerChangements(Date.now())
  return db.prepare('SELECT * FROM changements ORDER BY detecte_le DESC, id DESC LIMIT 200').all().map(lire)
}

export function changementsNonVus() {
  return db.prepare('SELECT * FROM changements WHERE vu = 0 ORDER BY detecte_le, id').all().map(lire)
}

export function marquerVu(id) {
  db.prepare('UPDATE changements SET vu = 1 WHERE id = ?').run(id)
}

export function toutMarquerVu() {
  db.exec('UPDATE changements SET vu = 1 WHERE vu = 0')
}
