<script>
  import { onMount } from 'svelte'
  import { ajouterJours, cleJour, estAujourdhui, formaterHeure, heureDecimale } from './dates.js'
  import { NATURES } from '$lib/partiels/natures.js'
  import { LIBELLES_CHANGEMENT } from '$lib/changements/libelles.js'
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
    return `top:${((haut - heureMin) / total) * 100}%;` +
      `height:${((heureDecimale(c.fin) - haut) / total) * 100}%;` +
      `left:${(c.voie / c.nbVoies) * 100}%;width:${100 / c.nbVoies}%;--couleur:${c.couleur}`
  }
</script>

<div class="grille" style="--colonnes:{jours};--heures:{heureMax - heureMin};--h:{hauteurHeure}px;--entete:{HAUTEUR_ENTETE}px">
  {#each colonnes as colonne}
    <div class="entete" class:aujourdhui={colonne.aujourdhui}>
      <span>{colonne.date.toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
      <span class="numero">{colonne.date.getDate()}</span>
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
        <button
          class="cours"
          class:entreprise={c.estEntreprise}
          class:partiel={c.partiel}
          style="{position(c)}{c.partiel ? `;--epreuve:${NATURES[c.partiel.nature].couleur}` : ''}"
          onclick={() => onselect(c)}
        >
          <span class="contenu">
            {#if c.partiel || c.changement || c.memo}
              <span class="badges">
                {#if c.partiel}<span class="badge epreuve">{NATURES[c.partiel.nature].libelle}</span>{/if}
                {#if c.changement}<span class="badge jaune">{LIBELLES_CHANGEMENT[c.changement]}</span>{/if}
                {#if c.memo}<span class="badge memo">Note</span>{/if}
              </span>
            {/if}
            <strong>{c.estEntreprise ? (colonne.conge ? 'Congé' : 'Entreprise') : c.matiereAffichee}</strong>
            <span>{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}</span>
          </span>
          {#if c.salle && !c.estEntreprise}<span class="salle">{salleCourte(c.salle)}</span>{/if}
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
    gap: 0 2px;
  }
  .entete {
    position: sticky;
    top: 0;
    z-index: 3;
    background: var(--fond);
    box-shadow: 0 0 0 2px var(--fond);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 2px 0 6px;
    font-size: 11px;
    color: var(--texte-doux);
    text-transform: capitalize;
  }
  .numero {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    font-size: 15px;
    color: var(--texte);
  }
  .entete.aujourdhui { color: #c9bbff; font-weight: 700; }
  .entete.aujourdhui .numero { background: var(--accent); color: #fff; }
  .jour {
    position: relative;
    border-bottom: 1px solid #26223a;
    border-radius: 6px;
    background: repeating-linear-gradient(#26223a 0 1px, transparent 1px var(--h));
  }
  .jour.aujourdhui {
    background: repeating-linear-gradient(#34305a 0 1px, transparent 1px var(--h)), #211d36;
    box-shadow: inset 0 0 0 1px #4b3f86;
  }
  .jour.conge { opacity: 0.3; }
  .jour { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .journee { position: absolute; top: 0; left: 0; right: 0; z-index: 2; display: flex; flex-direction: column; gap: 1px; }
  .evenement-journee {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--couleur);
    font-size: 10px;
    font-weight: 700;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cours {
    position: absolute;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    padding: 0;
    border: 1px solid var(--fond);
    border-radius: 6px;
    background: var(--couleur);
    font-size: 11px;
    line-height: 1.25;
    text-align: left;
  }
  .contenu {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 3px 4px;
  }
  .salle {
    width: 100%;
    flex-shrink: 0;
    padding: 1px 4px;
    background: #0003;
    font-size: 11px;
    font-weight: 600;
    color: var(--texte) !important;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cours strong { font-size: 12px; overflow-wrap: break-word; hyphens: auto; max-width: 100%; }
  .cours span { color: #ecebf5; }
  .cours.entreprise {
    background: #22304a;
    border: 1px solid #2f4266;
    border-left: 4px solid #5b8def;
    color: #d6e4ff;
  }
  .cours.entreprise span { color: #9fb6e0; }
  .cours.partiel { border: 2px solid var(--epreuve); }
  .badges { display: flex; flex-wrap: wrap; gap: 2px; margin-bottom: 2px; }
  .badge { padding: 0 4px; border-radius: 4px; font-size: 9px; font-weight: 700; text-transform: uppercase; color: var(--fond) !important; }
  .badge.epreuve { background: var(--epreuve); }
  .badge.jaune { background: var(--jaune); }
  .badge.memo { background: #e6e1f7; }
  .maintenant {
    position: absolute;
    left: -3px;
    right: 0;
    height: 2px;
    background: #ff3b3b;
    pointer-events: none;
    z-index: 2;
  }
  .maintenant::before {
    content: '';
    position: absolute;
    left: -3px;
    top: -3px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ff3b3b;
  }
</style>
