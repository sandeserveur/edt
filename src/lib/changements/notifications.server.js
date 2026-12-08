import { notifier } from '$lib/notifications/ntfy.server.js'
import { formaterHeureSeule, formaterJourHeure } from '$lib/notifications/format.server.js'
import { afficherMatiere } from '$lib/reglages/matieres.server.js'

const HORIZON_MS = 48 * 3600000
const MAX_DETAILLES = 3

const TITRES = { nouveau: 'Nouveau cours', annule: 'Cours annulé', deplace: 'Cours déplacé', salle: 'Changement de salle' }

function ligne({ type, avant, apres }) {
  if (type === 'annule') return `${formaterJourHeure(avant.debut)}–${formaterHeureSeule(avant.fin)}`
  if (type === 'deplace') return `${formaterJourHeure(avant.debut)} → ${formaterJourHeure(apres.debut)}–${formaterHeureSeule(apres.fin)}${apres.salle ? ` · ${apres.salle}` : ''}`
  if (type === 'salle') return `${formaterJourHeure(apres.debut)} · ${avant.salle || '—'} → ${apres.salle || '—'}`
  return `${formaterJourHeure(apres.debut)}–${formaterHeureSeule(apres.fin)}${apres.salle ? ` · ${apres.salle}` : ''}`
}

export async function notifierChangements(changements) {
  const maintenant = Date.now()
  const proches = changements.filter(({ cours, avant, apres }) => {
    const debut = Math.min(...[avant?.debut, apres?.debut].filter(Boolean))
    return !cours.estEntreprise && debut <= maintenant + HORIZON_MS && (apres ?? avant).fin >= maintenant
  })
  if (!proches.length) return
  if (proches.length > MAX_DETAILLES) {
    await notifier({
      titre: `${proches.length} changements dans les 48 h`,
      message: proches.map(c => `${TITRES[c.type]} : ${afficherMatiere(c.cours.matiere).matiereAffichee}`).join('\n'),
      priorite: 4,
      tags: ['warning'],
      chemin: '/changements'
    })
    return
  }
  for (const c of proches) {
    await notifier({
      titre: `${TITRES[c.type]} : ${afficherMatiere(c.cours.matiere).matiereAffichee}`,
      message: ligne(c),
      priorite: 4,
      tags: ['warning'],
      chemin: '/changements'
    })
  }
}
