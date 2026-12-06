const FUSEAU = 'Europe/Paris'

export function formaterJourHeure(timestamp) {
  return new Date(timestamp).toLocaleString('fr-FR', { timeZone: FUSEAU, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}

export function formaterHeureSeule(timestamp) {
  return new Date(timestamp).toLocaleTimeString('fr-FR', { timeZone: FUSEAU, hour: '2-digit', minute: '2-digit' })
}
