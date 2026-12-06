export function nomMatiere(libelle) {
  return libelle.replace(/^SI4\s*\/?\s*A\s+/i, '').replace(/^SI4 PS7:\s*/i, '')
}

export function nomUe(libelle) {
  return libelle.replace(/^(S\d+\s+)?UE\s+/i, '').replace(/^SI4 PS7:\s*/i, '')
}

export function formaterNombre(nombre) {
  return nombre.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}
