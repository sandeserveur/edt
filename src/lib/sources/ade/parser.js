const TYPE = /^(CM|TD|TP|DS|CC|EXAM)\s*-\s*/i
const ENSEIGNANT = /^[A-ZÀ-Þ][A-ZÀ-Þ'-]*(?: [A-ZÀ-Þ][A-ZÀ-Þ'-]*)* [A-ZÀ-Þ][a-zà-ÿ]/
const IGNOREES = /^(EI[A-Z0-9]+-\d+\s*-|GD - |Enseignant\(e\) non communiqué)/

function deplier(texte) {
  return texte.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '')
}

function desechapper(valeur) {
  return valeur.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
}

const FUSEAU = 'Europe/Paris'

function decalage(instant, fuseau) {
  const parties = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(instant).map(p => [p.type, p.value]))
  return Date.UTC(+parties.year, parties.month - 1, +parties.day, +parties.hour, +parties.minute, +parties.second) - instant
}

function fuseauValide(fuseau) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: fuseau })
    return true
  } catch {
    return false
  }
}

function dateUtc(champ) {
  if (!champ) return null
  const m = champ.valeur.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/)
  if (!m) return null
  const [, a, mo, j, h = 0, mi = 0, s = 0, z] = m
  const local = Date.UTC(+a, mo - 1, +j, +h, +mi, +s)
  if (z) return local
  const fuseau = champ.params.TZID && fuseauValide(champ.params.TZID) ? champ.params.TZID : FUSEAU
  const estime = local - decalage(local, fuseau)
  return local - decalage(estime, fuseau)
}

function lireEvenement(bloc) {
  const champs = {}
  const dates = {}
  for (const ligne of bloc.split('\n')) {
    const i = ligne.indexOf(':')
    if (i <= 0) continue
    const [nom, ...params] = ligne.slice(0, i).split(';')
    const valeur = ligne.slice(i + 1)
    champs[nom] = desechapper(valeur)
    dates[nom] = {
      valeur,
      params: Object.fromEntries(params.map(p => [p.split('=')[0].toUpperCase(), p.slice(p.indexOf('=') + 1).replace(/^"|"$/g, '')]))
    }
  }
  return { champs, dates }
}

const echapper = texte => texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function versCours({ champs, dates }, MATIERE) {
  const titre = (champs.SUMMARY ?? '').trim()
  const debut = dateUtc(dates.DTSTART)
  const journee = dates.DTSTART?.params.VALUE === 'DATE' || /^\d{8}$/.test(dates.DTSTART?.valeur.trim() ?? '')
  const fin = dateUtc(dates.DTEND) ?? (debut === null ? null : debut + (journee ? 86400000 : 0))
  const lignes = (champs.DESCRIPTION ?? '').split('\n').map(l => l.trim()).filter(Boolean)
  const ligneMatiere = lignes.map(l => l.match(MATIERE)).find(Boolean)
  return {
    uid: champs.UID,
    debut,
    fin,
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
  const parUid = new Map()
  for (const m of deplier(texte).matchAll(/BEGIN:VEVENT\n([\s\S]*?)END:VEVENT/g)) {
    const cours = versCours(lireEvenement(m[1]), matiere)
    if (cours.uid && cours.debut !== null) parUid.set(cours.uid, cours)
  }
  return [...parUid.values()].sort((a, b) => a.debut - b.debut)
}
