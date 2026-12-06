import db from '$lib/server/db.js'

db.exec('CREATE TABLE IF NOT EXISTS reglages (cle TEXT PRIMARY KEY, valeur TEXT)')

const DEFAUTS = {
  numero_etudiant: '',
  jours_affiches: 5,
  vue_mois: false,
  jours_avant: 180,
  jours_apres: 180,
  intervalle_maj_min: 15,
  fenetre_changements_jours: 14
}

function valeurValide(valeur, defaut) {
  if (typeof defaut === 'number') return Number.isInteger(valeur) && valeur >= 0
  return typeof valeur === typeof defaut
}

export function lireReglages() {
  const lignes = db.prepare('SELECT cle, valeur FROM reglages').all()
  return { ...DEFAUTS, ...Object.fromEntries(lignes.map(l => [l.cle, JSON.parse(l.valeur)])) }
}

export function ecrireReglages(valeurs) {
  const ecrire = db.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur')
  db.transaction(() => {
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (cle in DEFAUTS && valeurValide(valeur, DEFAUTS[cle])) ecrire.run(cle, JSON.stringify(valeur))
    }
  })()
}
