const TYPE = /^(CM|TD|TP|DS|CC|EXAM)\s*-\s*/i
const ENSEIGNANT = /^[A-ZÀ-Þ][A-ZÀ-Þ'-]*(?: [A-ZÀ-Þ][A-ZÀ-Þ'-]*)* [A-ZÀ-Þ][a-zà-ÿ]/
const IGNOREES = /^(EI[A-Z0-9]+-\d+\s*-|GD - |Enseignant\(e\) non communiqué)/

function deplier(texte) {
  return texte.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '')
}

function desechapper(valeur) {
  return valeur.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
}

function dateUtc(valeur) {
  const [, a, mo, j, h, mi, s] = valeur.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
  return Date.UTC(+a, mo - 1, +j, +h, +mi, +s)
}

function lireEvenement(bloc) {
  const champs = {}
  for (const ligne of bloc.split('\n')) {
    const i = ligne.indexOf(':')
    if (i > 0) champs[ligne.slice(0, i).split(';')[0]] = desechapper(ligne.slice(i + 1))
  }
  return champs
}

const echapper = texte => texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function versCours(champs, MATIERE) {
  const titre = champs.SUMMARY.trim()
  const lignes = (champs.DESCRIPTION ?? '').split('\n').map(l => l.trim()).filter(Boolean)
  const ligneMatiere = lignes.map(l => l.match(MATIERE)).find(Boolean)
  return {
    uid: champs.UID,
    debut: dateUtc(champs.DTSTART),
    fin: dateUtc(champs.DTEND),
    titre,
    type: titre.match(TYPE)?.[1].toUpperCase() ?? null,
    matiere: ligneMatiere?.[1] ?? titre.replace(TYPE, '').trim(),
    salle: (champs.LOCATION ?? '').split(',').map(s => s.trim()).filter(Boolean).join(', '),
    groupes: lignes.filter(l => !ENSEIGNANT.test(l) && !MATIERE.test(l) && !IGNOREES.test(l)),
    enseignants: lignes.filter(l => ENSEIGNANT.test(l)),
    estEntreprise: /temps en entreprise/i.test(titre)
  }
}

export function parserIcal(texte, filiere = 'SI4') {
  const matiere = new RegExp(`^\\S+ - (?:ECUE|UE) (.+?)(?: ${echapper(filiere)})?(?: FIS[AE])?$`)
  return [...deplier(texte).matchAll(/BEGIN:VEVENT\n([\s\S]*?)END:VEVENT/g)]
    .map(m => versCours(lireEvenement(m[1]), matiere))
    .sort((a, b) => a.debut - b.debut)
}
