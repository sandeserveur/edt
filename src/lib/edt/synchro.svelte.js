import { invalidate } from '$app/navigation'
import { api } from '$lib/api.js'

export const etatSynchro = $state({ enCours: false })

async function synchroniser() {
  etatSynchro.enCours = true
  try {
    await api('/api/edt/synchro', { methode: 'POST' })
  } catch {}
  await invalidate('app:edt')
  etatSynchro.enCours = false
}

export function demarrerSynchro(intervalleMin) {
  let minuteur
  const lancer = () => {
    clearInterval(minuteur)
    synchroniser()
    minuteur = setInterval(synchroniser, intervalleMin * 60000)
  }
  const visibilite = () => (document.hidden ? clearInterval(minuteur) : lancer())
  lancer()
  document.addEventListener('visibilitychange', visibilite)
  return () => {
    clearInterval(minuteur)
    document.removeEventListener('visibilitychange', visibilite)
  }
}
