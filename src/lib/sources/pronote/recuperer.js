import puppeteer from 'puppeteer-core'
import * as env from '$app/env/private'
import { lireReleve } from './releve.js'
import { lireBulletin } from './bulletin.js'

const URL_PRONOTE_DEFAUT = 'https://sco.polytech.unice.fr/1/etudiant?identifiant=4Dv6GCy25dNG8Bb4'
const DELAI_MS = 60000
const CHOIX_PERIODE = '[role=combobox][aria-label="Sélectionnez une période"]'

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

function chercher(objet, cle) {
  if (!objet || typeof objet !== 'object') return undefined
  if (Array.isArray(objet[cle])) return objet[cle]
  for (const valeur of Object.values(objet)) {
    const trouve = chercher(valeur, cle)
    if (trouve) return trouve
  }
}

function attendrePage(page, id) {
  const reponse = page.waitForResponse(
    async r => r.url().includes('appelfonction') && (await r.text()).includes(`"id":"${id}"`),
    { timeout: DELAI_MS * 3 }
  )
  reponse.catch(() => {})
  return reponse
}

async function donneesPage(reponse) {
  return JSON.parse(await (await reponse).text()).dataSec.data
}

async function cliquerMenu(page, texte) {
  const limite = Date.now() + DELAI_MS
  while (!(await page.evaluate(t => {
    const element = [...document.querySelectorAll('*')].filter(e => e.offsetParent && e.innerText?.trim() === t).pop()
    element?.click()
    return Boolean(element)
  }, texte))) {
    if (Date.now() > limite) throw new Error(`« ${texte} » introuvable sur PRONOTE`)
    await pause(500)
  }
}

async function choixPeriodeVisible(page) {
  return (await page.evaluateHandle(s => [...document.querySelectorAll(s)].filter(e => e.offsetParent).pop(), CHOIX_PERIODE)).asElement()
}

async function lireBulletins(page, periodes) {
  const premier = attendrePage(page, 'PageBulletin')
  await cliquerMenu(page, 'Bulletin')
  const donnees = await donneesPage(premier)
  const choix = await choixPeriodeVisible(page)
  const affichee = choix ? await choix.evaluate(e => e.innerText.trim()) : null
  const bulletins = new Map()
  if (affichee) bulletins.set(affichee, lireBulletin(donnees))
  for (const periode of periodes) {
    if (bulletins.has(periode)) continue
    const reponse = attendrePage(page, 'PageBulletin')
    await (await choixPeriodeVisible(page)).click()
    await cliquerTexte(page, periode, 10000)
    bulletins.set(periode, lireBulletin(await donneesPage(reponse)))
  }
  return bulletins
}

export async function recupererReleves() {
  if (!env.CAS_IDENTIFIANT || !env.CAS_MOT_DE_PASSE) throw new Error('Identifiants université non renseignés')
  const navigateur = await puppeteer.launch({
    executablePath: env.CHEMIN_CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  try {
    const page = await navigateur.newPage()
    await page.setViewport({ width: 1280, height: 900 })
    let periodes = null
    page.on('response', async r => {
      if (periodes || !r.url().includes('appelfonction')) return
      try {
        const texte = await r.text()
        if (!texte.includes('"listePeriodes"')) return
        const liste = chercher(JSON.parse(texte), 'listePeriodes')?.filter(p => p.L && p.dates)
        if (liste?.length) periodes = liste.map(p => p.L)
      } catch {}
    })
    const premier = attendrePage(page, 'PageReleveDeNotes')
    await page.goto(env.URL_PRONOTE || URL_PRONOTE_DEFAUT, { waitUntil: 'networkidle2', timeout: DELAI_MS })
    await page.type('input[name=username]', env.CAS_IDENTIFIANT)
    await page.type('input[name=password]', env.CAS_MOT_DE_PASSE)
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2', timeout: DELAI_MS }), page.click('[name=submit]')])
    if (new URL(page.url()).hostname === 'login.unice.fr') throw new Error("Connexion à l'université refusée")
    await cliquerTexte(page, 'Fermer', 5000).catch(() => {})
    await cliquerTexte(page, 'Résultats')
    await cliquerTexte(page, 'Notes')
    const donneesAffichees = await donneesPage(premier)
    const affichee = (await page.$eval(CHOIX_PERIODE, e => e.innerText.trim())) || 'Période'
    const releves = [lireReleve(donneesAffichees, affichee)]
    for (const periode of periodes ?? []) {
      if (periode === affichee) continue
      const reponse = attendrePage(page, 'PageReleveDeNotes')
      await page.click(CHOIX_PERIODE)
      await cliquerTexte(page, periode, 10000)
      releves.push(lireReleve(await donneesPage(reponse), periode))
    }
    const ordre = periodes ?? [affichee]
    const bulletins = await lireBulletins(page, ordre).catch(() => null)
    return releves.map(r => ({ ...r, ordre: ordre.indexOf(r.periode), bulletin: bulletins?.get(r.periode) ?? null }))
  } finally {
    await navigateur.close()
  }
}
