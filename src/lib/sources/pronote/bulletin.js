import { nombre } from './releve.js'

export function lireBulletin(donnees) {
  return new Map(
    (donnees.ListeServices ?? [])
      .filter(s => s.matiere?.L)
      .map(s => [s.matiere.L, nombre(s.moyenneEleve)])
      .filter(([, moyenne]) => moyenne !== null)
  )
}
