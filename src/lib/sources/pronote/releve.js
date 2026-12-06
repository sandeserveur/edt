function nombre(champ) {
  const valeur = Number.parseFloat(String(champ?.V ?? '').replace(',', '.'))
  return Number.isFinite(valeur) ? valeur : null
}

export function lireReleve(donnees) {
  const ues = donnees.listeModules.map(m => ({
    libelle: m.L,
    coefficient: nombre(m.coefficient) ?? 0,
    ects: Number.parseFloat(m.ects) || 0,
    ordre: Number.parseInt(m.ordre) || 0
  }))
  const matieres = donnees.ListeServices
    .filter(s => s.module)
    .map(s => ({ libelle: s.matiere.L, ue: s.module.L, coefficient: nombre(s.coefficient) ?? 0 }))
  const notes = donnees.ListeServices.flatMap(s =>
    s.listeDevoirs
      .map(d => ({ matiere: s.matiere.L, note: nombre(d.note), bareme: nombre(d.bareme) ?? 20, coefficient: nombre(d.coefficient) ?? 1 }))
      .filter(n => n.note !== null)
  )
  return { periode: donnees.general?.listePeriodes?.[0]?.L ?? '', ues, matieres, notes }
}
