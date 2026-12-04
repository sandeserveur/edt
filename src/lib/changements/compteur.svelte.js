import { api } from '$lib/api.js'

export const compteur = $state({ nonVus: 0 })

export async function rafraichirCompteur() {
  try {
    compteur.nonVus = (await api('/api/changements')).filter(c => !c.vu).length
  } catch {}
}
