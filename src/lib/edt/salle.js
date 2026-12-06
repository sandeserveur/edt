const CODE_SALLE = /^Salle\s+([A-Z]\d{3})\b/

export function salleCourte(salle) {
  const codes = salle.split(',').map(s => s.trim().match(CODE_SALLE)?.[1]).filter(Boolean)
  if (!codes.length) return salle
  return codes.length > 1 ? `${codes[0]} +${codes.length - 1}` : codes[0]
}
