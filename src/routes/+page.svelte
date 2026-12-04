<script>
  import { invalidate } from '$app/navigation'
  import { api } from '$lib/api.js'
  import Grille from '$lib/edt/Grille.svelte'
  import Detail from '$lib/edt/Detail.svelte'
  import Heures from '$lib/edt/Heures.svelte'
  import { etatSynchro } from '$lib/edt/synchro.svelte.js'
  import { ajouterJours, debutJour, debutVue, estAujourdhui, formaterHeure, heureDecimale, pasVue } from '$lib/edt/dates.js'

  const CHOIX_JOURS = [1, 3, 5, 7]

  let { data } = $props()

  let donnees = $derived(data.donnees)
  let reglages = $state({ jours_affiches: CHOIX_JOURS.includes(data.reglages.jours_affiches) ? data.reglages.jours_affiches : 5 })
  let debut = $state(debutVue(new Date(), reglages.jours_affiches))
  let selectionUid = $state(null)
  let largeur = $state(0)
  let decalage = $state(0)
  let animation = $state(false)
  let directionEnCours = 0
  let toucher = null
  let dernierGlissement = 0

  let selection = $derived(donnees.cours.find(c => c.uid === selectionUid) ?? null)
  let pas = $derived(pasVue(reglages.jours_affiches))
  let panneaux = $derived([-1, 0, 1].map(o => ajouterJours(debut, o * pas)))
  const heureMin = 8

  function heureMaxDe(debutPanneau) {
    const fin = ajouterJours(debutPanneau, reglages.jours_affiches).getTime()
    const coursPanneau = donnees.cours.filter(c => c.debut >= debutPanneau.getTime() && c.debut < fin)
    return Math.max(18, ...coursPanneau.map(c => Math.ceil(heureDecimale(c.fin))))
  }

  let heureMax = $derived(heureMaxDe(debut))

  function contientAujourdhui() {
    const aujourdhui = debutJour(new Date())
    return aujourdhui >= debut && aujourdhui < ajouterJours(debut, reglages.jours_affiches)
  }

  async function changerJours(jours) {
    const reference = contientAujourdhui() ? new Date() : debut
    reglages.jours_affiches = jours
    debut = debutVue(reference, jours)
    await api('/api/reglages', { methode: 'PUT', corps: { jours_affiches: jours } }).catch(() => {})
  }

  function glisserVers(direction) {
    if (animation) return
    directionEnCours = direction
    animation = true
    decalage = -direction * largeur
  }

  function revenir() {
    if (decalage === 0) return
    directionEnCours = 0
    animation = true
    decalage = 0
  }

  function finAnimation(e) {
    if (e.target !== e.currentTarget) return
    if (directionEnCours) debut = ajouterJours(debut, directionEnCours * pas)
    directionEnCours = 0
    animation = false
    decalage = 0
  }

  function allerAujourdhui() {
    const cible = debutVue(new Date(), reglages.jours_affiches).getTime()
    if (cible === panneaux[2].getTime()) glisserVers(1)
    else if (cible === panneaux[0].getTime()) glisserVers(-1)
    else debut = new Date(cible)
  }

  function debutToucher(e) {
    if (animation) return
    toucher = { x: e.touches[0].clientX, y: e.touches[0].clientY, temps: Date.now(), horizontal: null }
  }

  function bougerToucher(e) {
    if (!toucher) return
    const dx = e.touches[0].clientX - toucher.x
    const dy = e.touches[0].clientY - toucher.y
    if (toucher.horizontal === null && Math.max(Math.abs(dx), Math.abs(dy)) > 8) toucher.horizontal = Math.abs(dx) > Math.abs(dy)
    if (toucher.horizontal) decalage = dx
  }

  function finToucher(e) {
    if (!toucher?.horizontal) {
      toucher = null
      return
    }
    const dx = e.changedTouches[0].clientX - toucher.x
    const vitesse = Math.abs(dx) / (Date.now() - toucher.temps)
    toucher = null
    dernierGlissement = Date.now()
    if (Math.abs(dx) > largeur / 4 || (vitesse > 0.5 && Math.abs(dx) > 20)) glisserVers(dx < 0 ? 1 : -1)
    else revenir()
  }

  function selectionner(c) {
    if (Date.now() - dernierGlissement > 300) selectionUid = c.uid
  }

  async function basculerPartiel(cours, nature) {
    if (nature) await api('/api/partiels', { methode: 'POST', corps: { uid: cours.uid, nature } })
    else await api(`/api/partiels/${cours.partiel.id}`, { methode: 'DELETE' })
    await invalidate('app:edt')
  }

  async function basculerConge(date, conge) {
    await api('/api/conges', { methode: 'PUT', corps: { date, conge } })
    await invalidate('app:edt')
  }

  let mois = $derived.by(() => {
    const fin = ajouterJours(debut, reglages.jours_affiches - 1)
    const format = date => date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    if (format(debut) === format(fin)) return format(debut)
    if (debut.getFullYear() === fin.getFullYear()) return `${debut.toLocaleDateString('fr-FR', { month: 'long' })} – ${format(fin)}`
    return `${format(debut)} – ${format(fin)}`
  })
  let derniereMaj = $derived(donnees.derniereMaj ? new Date(donnees.derniereMaj) : null)
</script>

<div class="page">
  <div class="barre">
    <button onclick={() => glisserVers(-1)} aria-label="Précédent">‹</button>
    <button onclick={allerAujourdhui}>Aujourd'hui</button>
    <button onclick={() => glisserVers(1)} aria-label="Suivant">›</button>
    {#if reglages}
      <div class="choix">
        {#each CHOIX_JOURS as n}
          <button class:actif={reglages.jours_affiches === n} onclick={() => changerJours(n)}>{n}j</button>
        {/each}
      </div>
    {/if}
  </div>

  <p class="etat">
    <strong class="mois">{mois}</strong>
    {#if etatSynchro.enCours}Mise à jour…{:else if derniereMaj}Mis à jour {estAujourdhui(derniereMaj) ? '' : `le ${derniereMaj.toLocaleDateString('fr-FR')} `}à {formaterHeure(derniereMaj)}{/if}
    {#if donnees.erreur}<span class="erreur">· {donnees.erreur}</span>{/if}
  </p>

  <div class="calendrier">
    <Heures {heureMin} {heureMax} />
    <div
      class="vue"
      bind:clientWidth={largeur}
      ontouchstart={debutToucher}
      ontouchmove={bougerToucher}
      ontouchend={finToucher}
      ontouchcancel={finToucher}
    >
      <div
        class="piste"
        style="transform:translateX(calc(-100% / 3 + {decalage}px));transition:{animation ? 'transform 250ms ease-out' : 'none'}"
        ontransitionend={finAnimation}
      >
        {#each panneaux as panneau (panneau.getTime())}
          <div class="panneau">
            <Grille cours={donnees.cours} debut={panneau} jours={reglages.jours_affiches} conges={donnees.conges} {heureMin} heureMax={heureMaxDe(panneau)} onselect={selectionner} />
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>

{#if selection}
  <Detail
    cours={selection}
    conges={donnees.conges}
    onclose={() => (selectionUid = null)}
    onpartiel={basculerPartiel}
    onconge={basculerConge}
  />
{/if}

<style>
  .barre { display: flex; gap: 6px; align-items: center; }
  .choix { display: flex; margin-left: auto; border-radius: 8px; overflow: hidden; }
  .choix button { border-radius: 0; padding: 6px 10px; }
  .choix button.actif { background: #8b6cff; color: #fff; }
  .etat { margin: 6px 0; font-size: 12px; color: #8f89ad; }
  .mois { margin-right: 6px; font-size: 15px; color: #ece9f5; text-transform: capitalize; }
  .erreur { color: #ff8a8a; }
  .page { display: flex; flex-direction: column; height: 100%; }
  .calendrier { flex: 1; min-height: 0; display: flex; align-items: flex-start; overflow-y: auto; }
  .vue { flex: 1; min-width: 0; overflow-x: clip; touch-action: pan-y; }
  .piste { display: flex; width: 300%; will-change: transform; }
  .panneau { flex: 0 0 calc(100% / 3); min-width: 0; overflow-x: clip; }
</style>
