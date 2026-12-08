<script>
  import { invalidate } from '$app/navigation'
  import { api } from '$lib/api.js'
  import Grille from '$lib/edt/Grille.svelte'
  import Detail from '$lib/edt/Detail.svelte'
  import Heures from '$lib/edt/Heures.svelte'
  import Bandeau from '$lib/edt/Bandeau.svelte'
  import Mois from '$lib/edt/Mois.svelte'
  import FormulaireEvenement from '$lib/edt/FormulaireEvenement.svelte'
  import { etatSynchro } from '$lib/edt/synchro.svelte.js'
  import { HAUTEUR_ENTETE, HAUTEUR_HEURE_MIN, MARGE_BAS } from '$lib/edt/mesures.js'
  import { ajouterJours, ajouterMois, cleJour, debutJour, debutVue, estAujourdhui, formaterHeure, heureDecimale, pasVue, premierDuMois } from '$lib/edt/dates.js'

  const CHOIX_JOURS = [1, 3, 5, 7]

  let { data } = $props()

  let donnees = $derived(data.donnees)
  let joursAffiches = $state(CHOIX_JOURS.includes(data.reglages.jours_affiches) ? data.reglages.jours_affiches : 5)
  let debut = $state(debutVue(new Date(), joursAffiches))
  let vueMois = $state(data.reglages.vue_mois === true)
  let moisAffiche = $state(premierDuMois(new Date()))
  let selectionUid = $state(null)
  let formulaire = $state(null)
  let largeur = $state(0)
  let hauteurCalendrier = $state(0)
  let decalage = $state(0)
  let animation = $state(false)
  let directionEnCours = 0
  let toucher = null
  let dernierGlissement = 0

  let selection = $derived(donnees.cours.find(c => c.uid === selectionUid) ?? null)
  let pas = $derived(pasVue(joursAffiches))
  let panneaux = $derived([-1, 0, 1].map(o => ajouterJours(debut, o * pas)))
  const heureMin = 8

  function heureMaxDe(debutPanneau) {
    const fin = ajouterJours(debutPanneau, joursAffiches).getTime()
    const coursPanneau = donnees.cours.filter(c => c.debut >= debutPanneau.getTime() && c.debut < fin)
    return Math.max(18, ...coursPanneau.map(c => Math.ceil(heureDecimale(c.fin))))
  }

  let heureMax = $derived(heureMaxDe(debut))
  let hauteurHeure = $derived(Math.max(HAUTEUR_HEURE_MIN, (hauteurCalendrier - HAUTEUR_ENTETE - MARGE_BAS) / (heureMax - heureMin)))

  function contientAujourdhui() {
    const aujourdhui = debutJour(new Date())
    return aujourdhui >= debut && aujourdhui < ajouterJours(debut, joursAffiches)
  }

  function enregistrerVue() {
    api('/api/reglages', { methode: 'PUT', corps: { jours_affiches: joursAffiches, vue_mois: vueMois } }).catch(() => {})
  }

  function changerJours(jours) {
    const reference = vueMois ? moisAffiche : contientAujourdhui() ? new Date() : debut
    joursAffiches = jours
    debut = debutVue(reference, jours)
    vueMois = false
    enregistrerVue()
  }

  function afficherMois() {
    moisAffiche = premierDuMois(contientAujourdhui() ? new Date() : debut)
    vueMois = true
    enregistrerVue()
  }

  function ouvrirJour(date) {
    debut = debutVue(date, joursAffiches)
    vueMois = false
    enregistrerVue()
  }

  function glisserVers(direction) {
    if (vueMois) {
      moisAffiche = ajouterMois(moisAffiche, direction)
      return
    }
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
    if (vueMois) {
      moisAffiche = premierDuMois(new Date())
      return
    }
    const cible = debutVue(new Date(), joursAffiches).getTime()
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
    if (Date.now() - dernierGlissement <= 300) return
    if (c.evenement?.genre === 'perso') ouvrirEvenement(c.evenement)
    else selectionUid = c.uid
  }

  const deuxChiffres = n => String(n).padStart(2, '0')
  const champDate = t => cleJour(t)
  const champHeure = t => { const d = new Date(t); return `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}` }

  function creerEvenement(date, minutes) {
    const fin = Math.min(minutes + 60, 23 * 60 + 59)
    formulaire = {
      id: null,
      titre: '',
      date: champDate(date),
      debut: `${deuxChiffres(Math.floor(minutes / 60))}:${deuxChiffres(minutes % 60)}`,
      fin: `${deuxChiffres(Math.floor(fin / 60))}:${deuxChiffres(fin % 60)}`,
      lieu: '',
      couleur: '#2f80ed',
      journee: false,
      repetition: 'aucune',
      jusqua: '',
      genre: 'perso'
    }
  }

  function ouvrirEvenement(e) {
    formulaire = {
      id: e.id,
      titre: e.titre,
      date: champDate(e.debut),
      debut: champHeure(e.debut),
      fin: champHeure(e.fin),
      lieu: e.lieu,
      couleur: e.couleur,
      journee: e.journee,
      repetition: e.repetition,
      jusqua: e.jusqua ? champDate(e.jusqua) : '',
      genre: e.genre
    }
  }

  async function enregistrerEvenement(valeurs) {
    if (formulaire.id) await api(`/api/evenements/${formulaire.id}`, { methode: 'PUT', corps: valeurs })
    else await api('/api/evenements', { methode: 'POST', corps: valeurs })
    formulaire = null
    await invalidate('app:edt')
  }

  async function supprimerEvenement() {
    if (!confirm(formulaire.repetition === 'hebdo' ? 'Supprimer toutes les occurrences de cet événement ?' : 'Supprimer cet événement ?')) return
    await api(`/api/evenements/${formulaire.id}`, { methode: 'DELETE' })
    formulaire = null
    await invalidate('app:edt')
  }

  async function basculerPartiel(cours, nature) {
    if (nature) await api('/api/partiels', { methode: 'POST', corps: { uid: cours.uid, nature } })
    else await api(`/api/partiels/${cours.partiel.id}`, { methode: 'DELETE' })
    await invalidate('app:edt')
  }

  async function enregistrerMemo(cours, texte) {
    await api('/api/memos', { methode: 'PUT', corps: { uid: cours.uid, texte } })
    await invalidate('app:edt')
  }

  async function basculerConge(date, conge) {
    await api('/api/conges', { methode: 'PUT', corps: { date, conge } })
    await invalidate('app:edt')
  }

  let mois = $derived.by(() => {
    if (vueMois) return moisAffiche.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    const fin = ajouterJours(debut, joursAffiches - 1)
    const format = date => date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    if (format(debut) === format(fin)) return format(debut)
    if (debut.getFullYear() === fin.getFullYear()) return `${debut.toLocaleDateString('fr-FR', { month: 'long' })} – ${format(fin)}`
    return `${format(debut)} – ${format(fin)}`
  })
  let derniereMaj = $derived(donnees.derniereMaj ? new Date(donnees.derniereMaj) : null)
</script>

<div class="page">
  <div class="barre">
    <button onclick={allerAujourdhui}>Aujourd'hui</button>
    <div class="fleches">
      <button onclick={() => glisserVers(-1)} aria-label="Précédent">‹</button>
      <button onclick={() => glisserVers(1)} aria-label="Suivant">›</button>
    </div>
    <div class="choix">
      {#each CHOIX_JOURS as n}
        <button class:actif={!vueMois && joursAffiches === n} onclick={() => changerJours(n)}>{n}j</button>
      {/each}
      <button class:actif={vueMois} onclick={afficherMois}>Mois</button>
    </div>
  </div>

  <Bandeau cours={donnees.cours} onselect={selectionner} />

  <p class="etat">
    <strong class="mois">{mois}</strong>
    {#if etatSynchro.enCours}Mise à jour…{:else if derniereMaj}Mis à jour {estAujourdhui(derniereMaj) ? '' : `le ${derniereMaj.toLocaleDateString('fr-FR')} `}à {formaterHeure(derniereMaj)}{/if}
    {#if donnees.erreur}<span class="erreur">· {donnees.erreur}</span>{/if}
  </p>

  {#if vueMois}
    <Mois cours={donnees.cours} conges={donnees.conges} mois={moisAffiche} onjour={ouvrirJour} onchanger={glisserVers} />
  {:else}
    <div class="calendrier" bind:clientHeight={hauteurCalendrier}>
      <Heures {heureMin} {heureMax} {hauteurHeure} />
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
              <Grille cours={donnees.cours} debut={panneau} jours={joursAffiches} conges={donnees.conges} {heureMin} heureMax={heureMaxDe(panneau)} {hauteurHeure} onselect={selectionner} oncreer={creerEvenement} />
            </div>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

{#if selection}
  <Detail
    cours={selection}
    conges={donnees.conges}
    onclose={() => (selectionUid = null)}
    onpartiel={basculerPartiel}
    onconge={basculerConge}
    onmemo={enregistrerMemo}
    onmodifier={() => { const e = selection.evenement; selectionUid = null; ouvrirEvenement(e) }}
  />
{/if}

{#if formulaire}
  <FormulaireEvenement valeurs={formulaire} onenregistrer={enregistrerEvenement} onsupprimer={supprimerEvenement} onclose={() => (formulaire = null)} />
{/if}

<style>
  .barre { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
  .fleches { display: flex; gap: 2px; margin-left: 4px; border-radius: 8px; overflow: hidden; }
  .fleches button { border-radius: 0; padding: 6px 14px; }
  .choix { display: flex; margin-left: auto; border-radius: 8px; overflow: hidden; }
  .choix button { border-radius: 0; padding: 6px 10px; }
  .choix button.actif { background: var(--accent); color: #fff; }
  .etat { margin: 16px 0 18px; font-size: 12px; color: var(--texte-discret); }
  .mois { margin-right: 6px; font-size: 15px; color: var(--texte); text-transform: capitalize; }
  .erreur { color: var(--erreur); }
  .page { display: flex; flex-direction: column; height: 100%; }
  .calendrier { flex: 1; min-height: 0; display: flex; align-items: flex-start; overflow-y: auto; }
  .vue { flex: 1; min-width: 0; overflow-x: clip; touch-action: pan-y; }
  .piste { display: flex; width: 300%; will-change: transform; }
  .panneau { flex: 0 0 calc(100% / 3); min-width: 0; overflow-x: clip; }
</style>
