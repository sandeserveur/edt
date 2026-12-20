import db from '#lib/server/db.js'
import { reglageValide } from '#lib/reglages/validation.js'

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

export function lireReglages() {
  const lignes = db.prepare('SELECT cle, valeur FROM reglages').all()
  const valeurs = lignes.map(l => [l.cle, JSON.parse(l.valeur)]).filter(([cle, valeur]) => cle in DEFAUTS && reglageValide(cle, valeur, DEFAUTS[cle]))
  return { ...DEFAUTS, ...Object.fromEntries(valeurs) }
}

export function ecrireReglages(valeurs) {
  const ecrire = db.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur')
  db.transaction(() => {
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (cle in DEFAUTS && reglageValide(cle, valeur, DEFAUTS[cle])) ecrire.run(cle, JSON.stringify(valeur))
    }
  })()
}
