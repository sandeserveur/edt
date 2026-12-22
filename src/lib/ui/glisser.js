const SEUIL_FERMETURE = 90
const SEUIL_AGRANDISSEMENT = 40

export function glisser(noeud, onclose) {
  let fermer = onclose
  let depart = null
  let decalage = 0
  let agrandie = false
  const poignee = noeud.querySelector('.poignee')

  const peutGrandir = () => !agrandie && noeud.scrollHeight > noeud.clientHeight + 4

  function majPoignee() {
    if (!poignee) return
    poignee.setAttribute('aria-label', agrandie ? 'Réduire' : peutGrandir() ? 'Agrandir' : 'Fermer')
  }

  function poser(agrandir) {
    agrandie = agrandir
    noeud.classList.toggle('agrandie', agrandie)
    noeud.style.maxHeight = ''
    noeud.style.transform = ''
    if (!agrandie) noeud.scrollTop = 0
    majPoignee()
  }

  function debut(e) {
    const surPoignee = !!e.target.closest('.poignee')
    if (!surPoignee && (noeud.scrollTop > 0 || e.target.closest('textarea, input, select'))) return (depart = null)
    depart = { y: e.touches[0].clientY, temps: Date.now(), hauteur: noeud.offsetHeight, surPoignee }
    decalage = 0
  }

  function bouger(e) {
    if (!depart) return
    const dy = e.touches[0].clientY - depart.y
    if (dy > 0) {
      decalage = dy
      noeud.classList.add('glisse')
      noeud.style.transform = `translateY(${dy}px)`
      e.preventDefault()
    } else if (peutGrandir() || (depart.surPoignee && !agrandie)) {
      decalage = dy
      noeud.classList.add('glisse')
      noeud.style.maxHeight = `${Math.min(depart.hauteur - dy, innerHeight - 24)}px`
      e.preventDefault()
    } else {
      depart = null
    }
  }

  function fin() {
    if (!depart) return
    const vitesse = Math.abs(decalage) / Math.max(1, Date.now() - depart.temps)
    depart = null
    noeud.classList.remove('glisse')
    if (decalage > SEUIL_FERMETURE || (decalage > 24 && vitesse > 0.5)) {
      if (agrandie) poser(false)
      else fermer()
    } else if (decalage < -SEUIL_AGRANDISSEMENT || (decalage < -16 && vitesse > 0.5)) {
      poser(true)
    } else {
      poser(agrandie)
    }
  }

  function clic(e) {
    if (!e.target.closest('.poignee')) return
    if (agrandie) poser(false)
    else if (peutGrandir()) poser(true)
    else fermer()
  }

  noeud.addEventListener('touchstart', debut, { passive: true })
  noeud.addEventListener('touchmove', bouger, { passive: false })
  noeud.addEventListener('touchend', fin)
  noeud.addEventListener('touchcancel', fin)
  noeud.addEventListener('click', clic)
  requestAnimationFrame(majPoignee)

  return {
    update(nouveau) {
      fermer = nouveau
    },
    destroy() {
      noeud.removeEventListener('touchstart', debut)
      noeud.removeEventListener('touchmove', bouger)
      noeud.removeEventListener('touchend', fin)
      noeud.removeEventListener('touchcancel', fin)
      noeud.removeEventListener('click', clic)
    }
  }
}
