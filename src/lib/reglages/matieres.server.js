import db from '$lib/server/db.js'

db.exec('CREATE TABLE IF NOT EXISTS matieres (cle TEXT PRIMARY KEY, nom TEXT, couleur TEXT, fusion_vers TEXT)')

const PALETTE = [
  '#d64545', '#2f80ed', '#27ae60', '#9b51e0', '#e67e22', '#16a5a5',
  '#d6458f', '#b8a01e', '#8d6e63', '#607d8b', '#7cb342', '#3949ab'
]

function couleurTeinte(teinte) {
  const s = 0.5
  const l = 0.45
  const canal = n => {
    const k = (n + teinte / 30) % 12
    const valeur = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(valeur * 255).toString(16).padStart(2, '0')
  }
  return `#${canal(0)}${canal(8)}${canal(4)}`
}

function couleurAuto(cle) {
  let hash = 0
  for (const caractere of cle) hash = (hash * 31 + caractere.codePointAt(0)) >>> 0
  return couleurTeinte(hash % 360)
}

function ligne(cle) {
  return db.prepare('SELECT * FROM matieres WHERE cle = ?').get(cle)
}

function cleFinale(cle) {
  const vues = new Set()
  let courante = cle
  while (!vues.has(courante)) {
    vues.add(courante)
    const suivante = ligne(courante)?.fusion_vers
    if (!suivante) return courante
    courante = suivante
  }
  return cle
}

export function afficherMatiere(cle) {
  const finale = cleFinale(cle)
  const l = ligne(finale)
  return { matiereAffichee: l?.nom || finale, couleur: l?.couleur || couleurAuto(finale) }
}

export function listerMatieres(cles) {
  return [...new Set(cles)].sort((a, b) => a.localeCompare(b)).map(cle => {
    const l = ligne(cle)
    return { cle, nom: l?.nom ?? '', couleur: l?.couleur || couleurAuto(cle), fusionVers: l?.fusion_vers ?? null }
  })
}

export function modifierMatiere({ cle, nom, couleur, fusionVers }) {
  if (fusionVers && cleFinale(fusionVers) === cle) throw new Error('Fusion circulaire')
  db.prepare(`INSERT INTO matieres (cle, nom, couleur, fusion_vers) VALUES (?, ?, ?, ?)
    ON CONFLICT(cle) DO UPDATE SET nom = excluded.nom, couleur = excluded.couleur, fusion_vers = excluded.fusion_vers`)
    .run(cle, nom || null, couleur || null, fusionVers || null)
}

export function attribuerCouleurs(cles) {
  const frequences = new Map()
  for (const cle of cles) frequences.set(cle, (frequences.get(cle) ?? 0) + 1)
  const sansCouleur = [...frequences.keys()]
    .filter(cle => !ligne(cle)?.couleur && !ligne(cle)?.fusion_vers)
    .sort((a, b) => frequences.get(b) - frequences.get(a))
  if (!sansCouleur.length) return
  const utilisees = new Set(db.prepare('SELECT couleur FROM matieres WHERE couleur IS NOT NULL').all().map(l => l.couleur))
  const ecrire = db.prepare('INSERT INTO matieres (cle, couleur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET couleur = excluded.couleur')
  db.transaction(() => {
    for (const cle of sansCouleur) {
      const couleur = PALETTE.find(c => !utilisees.has(c)) ?? couleurTeinte((utilisees.size * 137.508) % 360)
      utilisees.add(couleur)
      ecrire.run(cle, couleur)
    }
  })()
}
