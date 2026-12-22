export function comparerCours(anciens, nouveaux, maintenant, limite) {
  const proche = c => c.fin >= maintenant && c.debut <= limite
  const anciensParUid = new Map(anciens.map(c => [c.uid, c]))
  const nouveauxParUid = new Map(nouveaux.map(c => [c.uid, c]))
  const detectes = []
  for (const nouveau of nouveaux) {
    const ancien = anciensParUid.get(nouveau.uid)
    if (!ancien) {
      if (proche(nouveau)) detectes.push({ type: 'nouveau', cours: nouveau, avant: null, apres: nouveau })
      continue
    }
    if (!proche(ancien) && !proche(nouveau)) continue
    if (ancien.debut !== nouveau.debut || ancien.fin !== nouveau.fin) detectes.push({ type: 'deplace', cours: nouveau, avant: ancien, apres: nouveau })
    else if (ancien.salle !== nouveau.salle) detectes.push({ type: 'salle', cours: nouveau, avant: ancien, apres: nouveau })
  }
  for (const ancien of anciens) {
    if (!nouveauxParUid.has(ancien.uid) && proche(ancien)) detectes.push({ type: 'annule', cours: ancien, avant: ancien, apres: null })
  }
  return detectes
}
