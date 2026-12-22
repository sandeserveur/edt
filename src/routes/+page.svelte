<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import Grille from '#lib/edt/Grille.svelte'
  import Detail from '#lib/edt/Detail.svelte'
  import Heures from '#lib/edt/Heures.svelte'
  import Bandeau from '#lib/edt/Bandeau.svelte'
  import Mois from '#lib/edt/Mois.svelte'
  import FormulaireEvenement from '#lib/edt/FormulaireEvenement.svelte'
  import Icone from '#lib/ui/Icone.svelte'
  import { etatSynchro } from '#lib/edt/synchro.svelte.js'
  import { HAUTEUR_ENTETE, HAUTEUR_HEURE_MIN, MARGE_BAS } from '#lib/edt/mesures.js'
  import { ajouterJours, ajouterMois, cleJour, debutJour, debutVue, estAujourdhui, formaterHeure, heureDecimale, pasVue, premierDuMois } from '#lib/edt/dates.js'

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
  <header class="barre">
    <div class="titre">
      <h1>{mois}</h1>
      <p class="etat" class:erreur={donnees.erreur}>
        {#if etatSynchro.enCours}
          <span class="point actif"></span>Mise à jour…
        {:else if donnees.erreur}
          <Icone nom="attention" taille={13} />{donnees.erreur}
        {:else if derniereMaj}
          <span class="point"></span>À jour · {estAujourdhui(derniereMaj) ? '' : `${derniereMaj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} `}{formaterHeure(derniereMaj)}
        {/if}
      </p>
    </div>
    <div class="navigation">
      <button class="bouton-icone" onclick={() => glisserVers(-1)} aria-label="Précédent"><Icone nom="gauche" /></button>
      <button class="aujourdhui" onclick={allerAujourdhui}>Aujourd'hui</button>
      <button class="bouton-icone" onclick={() => glisserVers(1)} aria-label="Suivant"><Icone nom="droite" /></button>
    </div>
  </header>

  <div class="segmente vues" role="tablist" aria-label="Vue">
    {#each CHOIX_JOURS as n}
      <button role="tab" aria-selected={!vueMois && joursAffiches === n} class:actif={!vueMois && joursAffiches === n} onclick={() => changerJours(n)}>{n === 1 ? 'Jour' : `${n} j`}</button>
    {/each}
    <button role="tab" aria-selected={vueMois} class:actif={vueMois} onclick={afficherMois}>Mois</button>
  </div>

  <Bandeau cours={donnees.cours} onselect={selectionner} />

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
  .barre { display: flex; gap: 8px; align-items: center; min-height: 52px; }
  .titre { flex: 1; min-width: 0; }
  h1 {
    overflow: hidden;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.02em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  h1::first-letter { text-transform: uppercase; }
  .etat {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 2px 0 0;
    overflow: hidden;
    font-size: 12px;
    color: var(--texte-3);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .etat.erreur { color: var(--danger); }
  .point { width: 6px; height: 6px; border-radius: 50%; background: var(--succes); }
  .point.actif { background: var(--alerte); animation: pulse 1s infinite alternate; }
  @keyframes pulse { to { opacity: 0.3; } }
  .navigation { display: flex; align-items: center; gap: 2px; }
  .aujourdhui {
    min-height: 34px;
    padding: 0 12px;
    border: 1px solid var(--bordure-forte);
    border-radius: 999px;
    background: transparent;
    font-size: 13px;
  }
  .vues { margin: 6px 0 4px; }
  .page { display: flex; flex-direction: column; height: 100%; }
  .calendrier { flex: 1; min-height: 0; display: flex; align-items: flex-start; overflow-y: auto; }
  .vue { flex: 1; min-width: 0; overflow-x: clip; touch-action: pan-y; }
  .piste { display: flex; width: 300%; will-change: transform; }
  .panneau { flex: 0 0 calc(100% / 3); min-width: 0; overflow-x: clip; }
</style>
