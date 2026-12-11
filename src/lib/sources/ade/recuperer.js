import { env } from '$env/dynamic/private'
import { parserIcal } from './parser.js'

const URL_ADE_DEFAUT = 'https://edt.univ-cotedazur.fr/jsp/custom/modules/plannings/anonymous_cal.jsp'

export async function recupererCours(numeroEtudiant, premiereDate, derniereDate) {
  const url = new URL(env.URL_ADE || URL_ADE_DEFAUT)
  url.search = new URLSearchParams({
    code: numeroEtudiant,
    projectId: env.ADE_PROJET || '6',
    calType: 'ical',
    firstDate: premiereDate,
    lastDate: derniereDate
  })
  const reponse = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!reponse.ok) throw new Error(`ADE a répondu ${reponse.status}`)
  return parserIcal(await reponse.text(), env.FILIERE || 'SI4')
}
