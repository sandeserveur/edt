import { nombre } from './releve.js'

const entier = valeur => (valeur === '' || valeur === null || valeur === undefined || !Number.isInteger(Number(valeur)) ? null : Number(valeur))

function detailsMatiere(service) {
  return {
    moyenne: nombre(service.moyenneEleve),
    rang: entier(service.rang),
    rangMax: entier(service.rangMax),
    promo: { moyenne: nombre(service.moyenneClasse), min: nombre(service.moyenneInf), max: nombre(service.moyenneSup) },
    absences: service.strAbsences || null
  }
}

function detailsGeneral(general) {
  if (nombre(general?.moyenneEleve) === null) return null
  return {
    moyenne: nombre(general.moyenneEleve),
    promo: nombre(general.moyenneClasse),
    rang: entier(general.rang),
    rangMax: entier(general.rangMax),
    ects: entier(general.ects),
    ectsMax: entier(general.ectsMax),
    annuel: { moyenne: nombre(general.moyenneAnnuelleEleve), ects: entier(general.ectsAnnuel), ectsMax: entier(general.ectsAnnuelMax) }
  }
}

export function lireBulletin(donnees) {
  const matieres = new Map(
    (donnees.ListeServices ?? [])
      .filter(s => s.matiere?.L)
      .map(s => [s.matiere.L, detailsMatiere(s)])
      .filter(([, details]) => details.moyenne !== null)
  )
  return { matieres, general: detailsGeneral(donnees.general) }
}
