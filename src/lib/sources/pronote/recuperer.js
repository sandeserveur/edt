import puppeteer from 'puppeteer-core'
import { env } from '$env/dynamic/private'
import { lireReleve } from './releve.js'

const URL_PRONOTE_DEFAUT = 'https://sco.polytech.unice.fr/1/etudiant?identifiant=4Dv6GCy25dNG8Bb4'
const DELAI_MS = 60000

const pause = ms => new Promise(r => setTimeout(r, ms))

async function cliquerTexte(page, texte, delai = DELAI_MS) {
  const limite = Date.now() + delai
  while (true) {
    const element = (await page.evaluateHandle(
      t => [...document.querySelectorAll('*')].filter(e => e.offsetParent && e.innerText?.trim() === t).pop(),
      texte
    )).asElement()
    try {
      if (!element) throw new Error(`« ${texte} » introuvable sur PRONOTE`)
      await element.click()
      return
    } catch (e) {
      if (Date.now() > limite) throw e
      await pause(500)
    }
  }
}

export async function recupererReleve() {
  if (!env.CAS_IDENTIFIANT || !env.CAS_MOT_DE_PASSE) throw new Error('Identifiants université non renseignés')
  const navigateur = await puppeteer.launch({
    executablePath: env.CHEMIN_CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  try {
    const page = await navigateur.newPage()
    await page.setViewport({ width: 1280, height: 900 })
    const reponse = page.waitForResponse(
      async r => r.url().includes('appelfonction') && (await r.text()).includes('"id":"PageReleveDeNotes"'),
      { timeout: DELAI_MS * 3 }
    )
    reponse.catch(() => {})
    await page.goto(env.URL_PRONOTE || URL_PRONOTE_DEFAUT, { waitUntil: 'networkidle2', timeout: DELAI_MS })
    await page.type('input[name=username]', env.CAS_IDENTIFIANT)
    await page.type('input[name=password]', env.CAS_MOT_DE_PASSE)
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2', timeout: DELAI_MS }), page.click('[name=submit]')])
    if (new URL(page.url()).hostname === 'login.unice.fr') throw new Error("Connexion à l'université refusée")
    await cliquerTexte(page, 'Fermer', 5000).catch(() => {})
    await cliquerTexte(page, 'Résultats')
    await cliquerTexte(page, 'Notes')
    return lireReleve(JSON.parse(await (await reponse).text()).dataSec.data)
  } finally {
    await navigateur.close()
  }
}
