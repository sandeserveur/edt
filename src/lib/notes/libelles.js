export function nomMatiere(libelle) {
  return libelle.replace(/^[A-Z]{2,5}\d\s*\/?\s*A\s+/i, '').replace(/^[A-Z]{2,5}\d [A-Z]+\d*:\s*/i, '')
}

export function nomUe(libelle) {
  return libelle.replace(/^(S\d+\s+)?UE\s+/i, '').replace(/^[A-Z]{2,5}\d [A-Z]+\d*:\s*/i, '')
}

export function formaterNombre(nombre) {
  return nombre.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}
