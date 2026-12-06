import { invalidate } from '$app/navigation'
import { api } from '$lib/api.js'

const ECART_MIN_MS = 60000

export const etatSynchro = $state({ enCours: false })

let derniere = 0
let arreter = () => {}

async function synchroniser() {
  derniere = Date.now()
  etatSynchro.enCours = true
  try {
    await api('/api/edt/synchro', { methode: 'POST' })
  } catch {}
  await invalidate('app:edt')
  etatSynchro.enCours = false
}

export function demarrerSynchro(intervalleMin) {
  arreter()
  const periode = Math.max(1, intervalleMin) * 60000
  let minuteur
  const planifier = () => {
    clearInterval(minuteur)
    minuteur = setInterval(synchroniser, periode)
  }
  const visibilite = () => {
    if (document.hidden) return clearInterval(minuteur)
    if (Date.now() - derniere > ECART_MIN_MS) synchroniser()
    planifier()
  }
  synchroniser()
  planifier()
  document.addEventListener('visibilitychange', visibilite)
  arreter = () => {
    clearInterval(minuteur)
    document.removeEventListener('visibilitychange', visibilite)
  }
  return arreter
}
