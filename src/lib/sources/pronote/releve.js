export function nombre(champ) {
  const valeur = Number.parseFloat(String(champ?.V ?? '').replace(',', '.'))
  return Number.isFinite(valeur) ? valeur : null
}

function modulesDesServices(services) {
  const vus = new Map()
  for (const s of services) if (s.module?.L && !vus.has(s.module.L)) vus.set(s.module.L, { L: s.module.L, ordre: vus.size })
  return [...vus.values()]
}

export function lireReleve(donnees, periode) {
  const services = donnees.ListeServices ?? []
  const ues = (donnees.listeModules ?? modulesDesServices(services)).map(m => ({
    periode,
    libelle: m.L,
    coefficient: nombre(m.coefficient) ?? 0,
    ects: Number.parseFloat(m.ects) || 0,
    ordre: Number.parseInt(m.ordre) || 0
  }))
  const matieres = services
    .filter(s => s.module)
    .map(s => ({ periode, libelle: s.matiere.L, ue: s.module.L, coefficient: nombre(s.coefficient) ?? 0 }))
  const notes = services.flatMap(s =>
    (s.listeDevoirs ?? [])
      .map(d => ({ periode, matiere: s.matiere.L, note: nombre(d.note), bareme: nombre(d.bareme) ?? 20, coefficient: nombre(d.coefficient) ?? 1 }))
      .filter(n => n.note !== null)
  )
  return { periode, ues, matieres, notes }
}
