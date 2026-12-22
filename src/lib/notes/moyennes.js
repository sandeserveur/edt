export const MOYENNE_UE = 10
export const MINIMUM_MATIERE = 7

const somme = (elements, valeur) => elements.reduce((total, e) => total + valeur(e), 0)

function moyennePonderee(elements) {
  const comptes = elements.filter(e => e.valeur !== null && e.coefficient > 0)
  const poids = somme(comptes, e => e.coefficient)
  return poids ? somme(comptes, e => e.valeur * e.coefficient) / poids : null
}

function statut(comptees, moyenne) {
  const notees = comptees.filter(m => m.moyenne !== null)
  if (!notees.length) return 'vide'
  if (notees.some(m => m.moyenne < MINIMUM_MATIERE)) return 'sous-minimum'
  return moyenne >= MOYENNE_UE ? 'ok' : 'sous-moyenne'
}

function notesConnues(matiere) {
  const notes = matiere.notes.filter(n => n.coefficient > 0)
  if (!matiere.depuisBulletin) return notes
  return [{ note: matiere.moyenne, bareme: 20, coefficient: somme(notes, n => n.coefficient) || 1 }]
}

function projeter(matiere, epreuves) {
  const notes = notesConnues(matiere)
  const poidsConnu = somme(notes, n => n.coefficient)
  const poidsAVenir = somme(epreuves, e => e.coefficient)
  if (!poidsConnu && !poidsAVenir) return { fixe: 0, variable: 1, total: 0 }
  const total = poidsConnu + poidsAVenir
  return { fixe: somme(notes, n => (n.note / n.bareme) * 20 * n.coefficient) / total, variable: poidsAVenir / total, total }
}

function besoinUe(comptees, projections) {
  const poidsUe = somme(comptees, m => m.coefficient)
  const variable = somme(comptees, m => (m.coefficient * projections.get(m.libelle).variable) / poidsUe)
  if (!variable) return null
  const fixe = somme(comptees, m => (m.coefficient * projections.get(m.libelle).fixe) / poidsUe)
  const bornes = [0, (MOYENNE_UE - fixe) / variable]
  for (const m of comptees) {
    const { fixe: f, variable: v } = projections.get(m.libelle)
    if (v) bornes.push((MINIMUM_MATIERE - f) / v)
    else if (f < MINIMUM_MATIERE) return Number.MAX_SAFE_INTEGER
  }
  return Math.max(...bornes)
}

export function calculerMoyennes({ ues, matieres, notes }, epreuves = []) {
  const resultatEpreuves = []
  const resultatUes = ues.map(ue => {
    const matieresUe = matieres
      .filter(m => m.ue === ue.libelle)
      .map(m => {
        const notesMatiere = notes.filter(n => n.matiere === m.libelle)
        const calculee = moyennePonderee(notesMatiere.map(n => ({ valeur: (n.note / n.bareme) * 20, coefficient: n.coefficient })))
        const bulletin = m.moyenneBulletin ?? null
        return {
          ...m,
          notes: notesMatiere,
          moyenne: bulletin ?? calculee,
          depuisBulletin: bulletin !== null,
          epreuves: epreuves.filter(e => e.matiere === m.libelle)
        }
      })
    const moyenne = moyennePonderee(matieresUe.map(m => ({ valeur: m.moyenne, coefficient: m.coefficient })))
    const comptees = matieresUe.filter(m => m.coefficient > 0)
    const projections = new Map(comptees.map(m => [m.libelle, projeter(m, m.epreuves)]))
    const besoin = besoinUe(comptees, projections)
    const poidsUe = somme(comptees, m => m.coefficient)
    for (const m of comptees) {
      for (const e of m.epreuves) {
        const poidsMatiere = e.coefficient / projections.get(m.libelle).total
        resultatEpreuves.push({ uid: e.uid, besoin, poidsMatiere, poidsUe: (poidsMatiere * m.coefficient) / poidsUe })
      }
    }
    const restant = [
      ...comptees.filter(m => !m.notes.length && !m.depuisBulletin && !m.epreuves.length).map(m => m.libelle),
      ...comptees.flatMap(m => m.epreuves.map(e => e.titre))
    ]
    return { ...ue, matieres: matieresUe, moyenne, statut: statut(comptees, moyenne), besoin, restant }
  })
  return { ues: resultatUes, epreuves: resultatEpreuves }
}
