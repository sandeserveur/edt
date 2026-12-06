import { nomMatiere } from './libelles.js'

const LONGUEUR_MIN = 4
const LONGUEUR_MIN_MOT = 3

function mots(texte) {
  return nomMatiere(texte)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

const normaliser = texte => mots(texte).join('')

export function trouverMatiere(noms, matieres) {
  const cibles = noms.map(normaliser).filter(n => n.length >= LONGUEUR_MIN)
  const candidats = matieres.map(m => ({ libelle: m.libelle, cle: normaliser(m.libelle) })).filter(c => c.cle.length >= LONGUEUR_MIN)
  const exact = candidats.find(c => cibles.includes(c.cle))
  if (exact) return exact.libelle
  const proche = candidats
    .filter(c => cibles.some(n => c.cle.includes(n) || n.includes(c.cle)))
    .sort((a, b) => a.cle.length - b.cle.length)[0]
  if (proche) return proche.libelle
  const motsCibles = noms.map(mots)
  const abregee = matieres.find(m => {
    const motsMatiere = mots(m.libelle).filter(mot => mot.length >= LONGUEUR_MIN_MOT)
    return motsMatiere.length && motsCibles.some(cible => motsMatiere.every(mot => cible.some(c => c.startsWith(mot))))
  })
  return abregee?.libelle ?? null
}
