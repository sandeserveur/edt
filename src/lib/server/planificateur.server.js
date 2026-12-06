import { synchroniser } from '$lib/edt/synchro.server.js'
import { envoyerRappels } from '$lib/partiels/rappels.server.js'
import { synchroniserNotes } from '$lib/notes/synchro.server.js'
import { lireReglages } from '$lib/reglages/reglages.server.js'

const INTERVALLE_NOTES_MS = 6 * 3600000

export function demarrerPlanificateur() {
  let derniersNotes = 0
  const tour = async () => {
    await synchroniser()
    await envoyerRappels().catch(() => {})
    if (Date.now() - derniersNotes >= INTERVALLE_NOTES_MS) {
      derniersNotes = Date.now()
      await synchroniserNotes()
    }
    setTimeout(tour, Math.max(1, lireReglages().intervalle_maj_min) * 60000)
  }
  tour()
}
