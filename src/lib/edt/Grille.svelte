<script>
  import { onMount } from 'svelte'
  import { ajouterJours, cleJour, estAujourdhui, formaterHeure, heureDecimale } from './dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import { LIBELLES_CHANGEMENT } from '#lib/changements/libelles.js'
  import { HAUTEUR_ENTETE } from './mesures.js'
  import { salleCourte } from './salle.js'

  let { cours, debut, jours, conges, heureMin, heureMax, hauteurHeure, onselect, oncreer } = $props()

  let maintenant = $state(Date.now())
  let appui = null

  function debutAppui(e, date) {
    if (e.target !== e.currentTarget || (e.pointerType === 'mouse' && e.button !== 0)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const heure = heureMin + ((e.clientY - rect.top) / rect.height) * (heureMax - heureMin)
    const minutes = Math.min(Math.floor(heure * 2) * 30, (heureMax - 1) * 60)
    appui = { x: e.clientX, y: e.clientY, minuteur: setTimeout(() => {
      appui = null
      navigator.vibrate?.(30)
      oncreer?.(date, minutes)
    }, 500) }
  }

  function bougerAppui(e) {
    if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 10) finAppui()
  }

  function finAppui() {
    if (appui) clearTimeout(appui.minuteur)
    appui = null
  }

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  function placer(liste) {
    const resultat = []
    let groupe = []
    let voies = []
    let finGroupe = 0
    const fermerGroupe = () => {
      for (const c of groupe) c.nbVoies = voies.length
      groupe = []
      voies = []
    }
    for (const c of [...liste].sort((a, b) => a.debut - b.debut)) {
      if (c.debut >= finGroupe) fermerGroupe()
      let voie = voies.findIndex(fin => fin <= c.debut)
      if (voie === -1) voie = voies.push(0) - 1
      voies[voie] = c.fin
      const place = { ...c, voie }
      groupe.push(place)
      resultat.push(place)
      finGroupe = Math.max(finGroupe, c.fin)
    }
    fermerGroupe()
    return resultat
  }

  let colonnes = $derived(
    Array.from({ length: jours }, (_, i) => {
      const date = ajouterJours(debut, i)
      const lendemain = ajouterJours(debut, i + 1)
      return {
        date,
        aujourdhui: estAujourdhui(date),
        conge: conges.includes(cleJour(date)),
        journee: cours.filter(c => c.evenement?.journee && c.debut >= date.getTime() && c.debut < lendemain.getTime()),
        cours: placer(cours.filter(c => !c.evenement?.journee && c.debut >= date.getTime() && c.debut < lendemain.getTime()))
      }
    })
  )

  let ligneMaintenant = $derived(((heureDecimale(maintenant) - heureMin) / (heureMax - heureMin)) * 100)

  const position = c => {
    const total = heureMax - heureMin
    const haut = Math.max(heureDecimale(c.debut), heureMin)
    return `top:calc(${((haut - heureMin) / total) * 100}% + 1px);` +
      `height:calc(${((heureDecimale(c.fin) - haut) / total) * 100}% - 2px);` +
      `left:${(c.voie / c.nbVoies) * 100}%;width:${100 / c.nbVoies}%;--couleur:${c.couleur}`
  }

  function mesurer(c) {
    const hauteur = (heureDecimale(c.fin) - Math.max(heureDecimale(c.debut), heureMin)) * hauteurHeure - 2
    const ligne = jours >= 7 ? 12 : jours >= 5 ? 13.2 : jours === 1 ? 18.75 : 15.6
    const badges = c.partiel || c.changement || c.memo ? 16 : 0
    const salle = c.salle ? (jours === 1 ? 22 : jours >= 5 ? 16 : 18) : 0
    const horaire = jours < 5 && hauteur >= 66 ? (jours === 1 ? 18 : 15) : 0
    const avecSalle = hauteur - 7 - badges - horaire - salle >= ligne
    const dispo = hauteur - 7 - badges - horaire - (avecSalle ? salle : 0)
    return {
      enLigne: hauteur < 32,
      lignes: Math.max(1, Math.floor(dispo / ligne)),
      horaire: horaire > 0,
      salle: avecSalle
    }
  }
</script>

<div class="grille" class:compacte={jours >= 5} class:large={jours === 1} class:semaine={jours === 7} style="--colonnes:{jours};--heures:{heureMax - heureMin};--h:{hauteurHeure}px;--entete:{HAUTEUR_ENTETE}px">
  {#each colonnes as colonne}
    <div class="entete" class:aujourdhui={colonne.aujourdhui}>
      <span class="nom-jour">{colonne.date.toLocaleDateString('fr-FR', { weekday: jours === 1 ? 'long' : 'short' }).replace('.', '')}</span>
      <span class="numero chiffre">{colonne.date.getDate()}</span>
    </div>
  {/each}

  {#each colonnes as colonne}
    <div
      class="jour"
      class:aujourdhui={colonne.aujourdhui}
      class:conge={colonne.conge}
      role="presentation"
      onpointerdown={e => debutAppui(e, colonne.date)}
      onpointermove={bougerAppui}
      onpointerup={finAppui}
      onpointercancel={finAppui}
      onpointerleave={finAppui}
      oncontextmenu={e => e.preventDefault()}
    >
      {#if colonne.journee.length}
        <div class="journee">
          {#each colonne.journee as c (c.uid)}
            <button class="evenement-journee" style="--couleur:{c.couleur}" onclick={() => onselect(c)}>{c.matiereAffichee}</button>
          {/each}
        </div>
      {/if}
      {#each colonne.cours as c (c.uid)}
        {@const m = mesurer(c)}
        <button
          class="cours"
          class:entreprise={c.estEntreprise}
          class:partiel={c.partiel}
          class:en-ligne={m.enLigne}
          style="{position(c)}{c.partiel ? `;--epreuve:${NATURES[c.partiel.nature].couleur}` : ''};--lignes:{m.lignes}"
          onclick={() => onselect(c)}
        >
          {#if c.estEntreprise}
            <span class="libelle-entreprise">{colonne.conge ? 'Congé' : 'Entreprise'}</span>
          {:else if m.enLigne}
            <strong>{c.matiereAffichee}</strong>
            {#if c.salle}<span class="salle-ligne chiffre">{salleCourte(c.salle)}</span>{/if}
          {:else}
            <span class="contenu">
              {#if c.partiel || c.changement || c.memo}
                <span class="badges">
                  {#if c.partiel}<span class="badge epreuve">{NATURES[c.partiel.nature].libelle}</span>{/if}
                  {#if c.changement}<span class="badge jaune">{LIBELLES_CHANGEMENT[c.changement]}</span>{/if}
                  {#if c.memo}<span class="badge memo">Note</span>{/if}
                </span>
              {/if}
              <strong>{c.matiereAffichee}</strong>
              {#if m.horaire}<span class="horaire chiffre">{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}</span>{/if}
            </span>
            {#if c.salle && m.salle}<span class="salle chiffre">{salleCourte(c.salle)}</span>{/if}
          {/if}
        </button>
      {/each}
      {#if colonne.aujourdhui && ligneMaintenant >= 0 && ligneMaintenant <= 100}
        <div class="maintenant" style="top:{ligneMaintenant}%"></div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(var(--colonnes), minmax(0, 1fr));
    grid-template-rows: var(--entete) calc(var(--heures) * var(--h));
    gap: 0 3px;
  }
  .entete {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    background: var(--fond);
    box-shadow: 0 0 0 3px var(--fond);
  }
  .nom-jour {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--texte-3);
  }
  .numero {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    font-size: 16px;
    font-weight: 650;
  }
  .entete.aujourdhui .nom-jour { color: var(--accent); }
  .entete.aujourdhui .numero { background: var(--accent-plein); color: #fff; }
  .jour {
    position: relative;
    border-radius: var(--rayon-s);
    background: repeating-linear-gradient(#ffffff0f 0 1px, transparent 1px var(--h));
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .jour.aujourdhui { background: repeating-linear-gradient(#ffffff12 0 1px, transparent 1px var(--h)), #a78bfa0d; }
  .jour.conge { opacity: 0.35; }
  .journee { position: absolute; top: 0; left: 0; right: 0; z-index: 2; display: flex; flex-direction: column; gap: 2px; }
  .evenement-journee {
    display: block;
    min-height: 20px;
    padding: 2px 6px;
    border-left: 3px solid var(--couleur);
    border-radius: 4px;
    background: color-mix(in srgb, var(--couleur) 40%, var(--fond));
    font-size: 11px;
    font-weight: 700;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cours {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 0;
    min-height: 0;
    overflow: hidden;
    padding: 0;
    border: 0;
    border-left: 3px solid var(--couleur);
    border-radius: 6px;
    background: color-mix(in srgb, var(--couleur) 32%, var(--fond));
    box-shadow: 0 0 0 1px var(--fond);
    font-size: 12px;
    font-weight: 400;
    line-height: 1.25;
    text-align: left;
  }
  .cours:active { transform: none; filter: brightness(1.2); }
  .contenu {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
    overflow: hidden;
    padding: 4px 5px 2px;
  }
  .cours strong {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lignes);
    overflow: hidden;
    font-size: 12.5px;
    font-weight: 650;
    line-height: 1.25;
    color: var(--texte);
    -webkit-hyphens: auto;
    hyphens: auto;
    overflow-wrap: break-word;
  }
  .horaire { font-size: 11px; color: color-mix(in srgb, var(--couleur) 25%, #fff); opacity: 0.9; }
  .salle {
    flex-shrink: 0;
    padding: 2px 5px 3px;
    background: #0000004d;
    font-size: 11px;
    font-weight: 700;
    color: var(--texte);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cours.en-ligne { flex-direction: row; align-items: center; gap: 4px; padding: 0 4px; }
  .cours.en-ligne strong { -webkit-line-clamp: 1; flex: 1; min-width: 0; font-size: 11px; white-space: nowrap; text-overflow: ellipsis; display: block; }
  .salle-ligne { flex-shrink: 0; font-size: 10px; font-weight: 700; color: var(--texte-2); }
  .compacte .cours strong { font-size: 11px; line-height: 1.2; }
  .compacte .contenu { padding: 3px 3px 1px; }
  .compacte .salle { padding: 1px 3px 2px; font-size: 10.5px; }
  .semaine .cours strong { font-size: 10px; }
  .large .cours strong { font-size: 15px; }
  .large .horaire { font-size: 13px; }
  .large .salle { font-size: 13px; padding: 3px 8px 4px; }
  .large .contenu { padding: 6px 8px 3px; }
  .cours.entreprise {
    align-items: center;
    justify-content: flex-start;
    padding-top: 10px;
    border-left-color: #94a3b880;
    background:
      repeating-linear-gradient(135deg, #94a3b80d 0 6px, transparent 6px 12px),
      #17161f;
  }
  .libelle-entreprise {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #cbd5e1b3;
    white-space: nowrap;
  }
  .compacte .libelle-entreprise { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 10.5px; }
  .cours.partiel { box-shadow: 0 0 0 1px var(--fond), inset 0 0 0 2px var(--epreuve); }
  .badges { display: flex; flex-wrap: wrap; gap: 2px; margin-bottom: 2px; }
  .badge {
    padding: 0 4px;
    border-radius: 4px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.03em;
    line-height: 1.6;
    text-transform: uppercase;
    color: #111;
  }
  .badge.epreuve { background: var(--epreuve); }
  .badge.jaune { background: var(--alerte); }
  .badge.memo { background: #e9e4fb; }
  .maintenant {
    position: absolute;
    left: -4px;
    right: 0;
    height: 2px;
    background: var(--maintenant);
    box-shadow: 0 0 6px #ff547080;
    pointer-events: none;
    z-index: 2;
  }
  .maintenant::before {
    content: '';
    position: absolute;
    left: -2px;
    top: -4px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--maintenant);
  }
</style>
