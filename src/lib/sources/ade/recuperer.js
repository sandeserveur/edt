import { parserIcal } from './parser.js'

const URL_ADE = 'https://edt.univ-cotedazur.fr/jsp/custom/modules/plannings/anonymous_cal.jsp'

export async function recupererCours(numeroEtudiant, premiereDate, derniereDate) {
  const url = new URL(URL_ADE)
  url.search = new URLSearchParams({
    code: numeroEtudiant,
    projectId: '6',
    calType: 'ical',
    firstDate: premiereDate,
    lastDate: derniereDate
  })
  const reponse = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!reponse.ok) throw new Error(`ADE a répondu ${reponse.status}`)
  return parserIcal(await reponse.text())
}
