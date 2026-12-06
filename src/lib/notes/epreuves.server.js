import db from '$lib/server/db.js'
import { trouverMatiere } from './correspondance.js'

db.exec(`CREATE TABLE IF NOT EXISTS epreuves_notes (
  uid TEXT PRIMARY KEY,
  matiere TEXT,
  coefficient REAL NOT NULL DEFAULT 1
)`)

export function lierEpreuves(epreuves, matieres) {
  const reglages = new Map(db.prepare('SELECT * FROM epreuves_notes').all().map(r => [r.uid, r]))
  const existe = new Set(matieres.map(m => m.libelle))
  return epreuves.map(e => {
    const reglage = reglages.get(e.uid)
    const choisie = reglage?.matiere && existe.has(reglage.matiere) ? reglage.matiere : null
    return {
      uid: e.uid,
      debut: e.debut,
      titre: e.matiereAffichee,
      matiere: choisie ?? trouverMatiere([e.matiereAffichee, e.matiere], matieres),
      liaisonAuto: !choisie,
      coefficient: reglage?.coefficient ?? 1
    }
  })
}

export function reglerEpreuve(uid, { matiere, coefficient }) {
  db.prepare(`INSERT INTO epreuves_notes (uid, matiere, coefficient) VALUES (?, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET matiere = excluded.matiere, coefficient = excluded.coefficient`)
    .run(uid, matiere || null, coefficient)
}
