export function debutJour(date) {
  const jour = new Date(date)
  jour.setHours(0, 0, 0, 0)
  return jour
}

export function ajouterJours(date, nombre) {
  const jour = new Date(date)
  jour.setDate(jour.getDate() + nombre)
  return jour
}

export function debutVue(date, jours) {
  const jour = debutJour(date)
  if (jours < 5) return jour
  const decalage = (jour.getDay() + 6) % 7
  return ajouterJours(jour, jours === 5 && decalage >= 5 ? 7 - decalage : -decalage)
}

export function pasVue(jours) {
  return jours < 5 ? jours : 7
}

export function heureDecimale(timestamp) {
  const date = new Date(timestamp)
  return date.getHours() + date.getMinutes() / 60
}

export function cleJour(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formaterHeure(timestamp) {
  return new Date(timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function formaterJour(date) {
  return new Date(date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function formaterDate(date) {
  return new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function estAujourdhui(date) {
  return cleJour(date) === cleJour(new Date())
}

export function premierDuMois(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function ajouterMois(date, nombre) {
  return new Date(date.getFullYear(), date.getMonth() + nombre, 1)
}
