import db from '#lib/server/db.js'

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

const resume = c => ({ debut: c.debut, fin: c.fin, salle: c.salle })

export function detecterChangements(anciens, nouveaux, jours) {
  const maintenant = Date.now()
  const limite = maintenant + jours * 86400000
  const proche = c => c.fin >= maintenant && c.debut <= limite
  const anciensParUid = new Map(anciens.map(c => [c.uid, c]))
  const nouveauxParUid = new Map(nouveaux.map(c => [c.uid, c]))
  const inserer = db.prepare('INSERT INTO changements (detecte_le, type, cours_uid, titre, matiere, avant, apres) VALUES (?, ?, ?, ?, ?, ?, ?)')
  const detectes = []
  const noter = (type, c, avant, apres) => {
    inserer.run(maintenant, type, c.uid, c.titre, c.matiere, avant && JSON.stringify(resume(avant)), apres && JSON.stringify(resume(apres)))
    detectes.push({ type, cours: c, avant, apres })
  }
  db.transaction(() => {
    for (const nouveau of nouveaux) {
      const ancien = anciensParUid.get(nouveau.uid)
      if (!ancien) {
        if (proche(nouveau)) noter('nouveau', nouveau, null, nouveau)
        continue
      }
      if (!proche(ancien) && !proche(nouveau)) continue
      if (ancien.debut !== nouveau.debut || ancien.fin !== nouveau.fin) noter('deplace', nouveau, ancien, nouveau)
      else if (ancien.salle !== nouveau.salle) noter('salle', nouveau, ancien, nouveau)
    }
    for (const ancien of anciens) {
      if (!nouveauxParUid.has(ancien.uid) && proche(ancien)) noter('annule', ancien, ancien, null)
    }
  })()
  return detectes
}

function lire(l) {
  return { id: l.id, detecteLe: l.detecte_le, type: l.type, uid: l.cours_uid, titre: l.titre, matiere: l.matiere, avant: JSON.parse(l.avant), apres: JSON.parse(l.apres), vu: l.vu === 1 }
}

export function listerChangements() {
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
