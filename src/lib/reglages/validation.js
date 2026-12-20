const COULEUR = /^#[0-9a-fA-F]{6}$/
const CLE_MAX = 200
const NOM_MAX = 100
const BORNES = {
  jours_avant: [0, 365],
  jours_apres: [0, 365],
  intervalle_maj_min: [5, 1440],
  fenetre_changements_jours: [1, 365]
}

function texteOptionnel(valeur, champ, max) {
  if (valeur === undefined || valeur === null || valeur === '') return null
  if (typeof valeur !== 'string' || valeur.length > max) throw new Error(`${champ} invalide`)
  return valeur.trim() || null
}

export function validerMatiere(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new Error('Corps invalide')
  const { cle, nom, couleur, fusionVers } = corps
  if (typeof cle !== 'string' || !cle.trim() || cle.length > CLE_MAX) throw new Error('cle invalide')
  const couleurValide = texteOptionnel(couleur, 'couleur', 7)
  if (couleurValide !== null && !COULEUR.test(couleurValide)) throw new Error('couleur invalide')
  return {
    cle,
    nom: texteOptionnel(nom, 'nom', NOM_MAX),
    couleur: couleurValide?.toLowerCase() ?? null,
    fusionVers: texteOptionnel(fusionVers, 'fusionVers', CLE_MAX)
  }
}

export function reglageValide(cle, valeur, defaut) {
  if (typeof defaut !== 'number') return typeof valeur === typeof defaut
  const [min, max] = BORNES[cle] ?? [0, Infinity]
  return Number.isInteger(valeur) && valeur >= min && valeur <= max
}
