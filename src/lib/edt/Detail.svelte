<script>
  import { fade, fly } from 'svelte/transition'
  import { cleJour, formaterDate, formaterHeure } from './dates.js'
  import { NATURES } from '$lib/partiels/natures.js'
  import { LIBELLES_CHANGEMENT_DETAIL } from '$lib/changements/libelles.js'

  let { cours, conges, onclose, onpartiel, onconge, onmemo, onmodifier } = $props()

  let conge = $derived(conges.includes(cleJour(cours.debut)))
  let panneau = $state(null)
  let decalage = $state(0)
  let toucher = $state(null)
  let memo = $state(cours.memo)

  function debutToucher(e) {
    toucher = panneau.scrollTop === 0 && e.target.tagName !== 'TEXTAREA' ? { y: e.touches[0].clientY, temps: Date.now() } : null
  }

  function bougerToucher(e) {
    if (!toucher) return
    decalage = Math.max(0, e.touches[0].clientY - toucher.y)
  }

  function finToucher() {
    if (!toucher) return
    const vitesse = decalage / (Date.now() - toucher.temps)
    toucher = null
    if (decalage > 80 || (vitesse > 0.5 && decalage > 20)) onclose()
    else decalage = 0
  }
</script>

<div class="fond" onclick={onclose} role="presentation" transition:fade={{ duration: 150 }}></div>
<div
  class="panneau"
  class:glisse={toucher}
  style="transform:translateY({decalage}px)"
  bind:this={panneau}
  ontouchstart={debutToucher}
  ontouchmove={bougerToucher}
  ontouchend={finToucher}
  ontouchcancel={finToucher}
  transition:fly={{ y: 300, duration: 200 }}
>
  <div class="bande" style="background:{cours.estEntreprise ? '#55536e' : cours.couleur}"></div>
  <h2>{cours.estEntreprise ? 'Temps en entreprise' : cours.matiereAffichee}</h2>
  {#if cours.salle}<p class="salle">📍 {cours.salle}</p>{/if}
  <p class="horaire">{formaterDate(cours.debut)} · {formaterHeure(cours.debut)}–{formaterHeure(cours.fin)}{cours.type ? ` · ${cours.type}` : ''}</p>
  {#if cours.enseignants.length}
    <p class="secondaire">👤 {#each cours.enseignants as nom, i}{#if i > 0}{', '}{/if}{#if i === cours.enseignants.length - 1}<strong>{nom}</strong>{:else}{nom}{/if}{/each}</p>
  {/if}
  {#if cours.groupes.length}<p class="secondaire">{cours.groupes.join(' · ')}</p>{/if}
  {#if !cours.evenement}<p class="secondaire">{cours.titre}</p>{/if}
  <textarea
    class="memo"
    rows="2"
    placeholder="Ajouter une note (TP à rendre, amener le PC…)"
    bind:value={memo}
    onchange={() => onmemo(cours, memo)}
  ></textarea>
  {#if cours.changement}<p class="changement">⚠ {LIBELLES_CHANGEMENT_DETAIL[cours.changement]}</p>{/if}

  <div class="actions">
    {#if cours.estEntreprise}
      <label class="case"><input type="checkbox" checked={conge} onchange={e => onconge(cleJour(cours.debut), e.currentTarget.checked)} /> Congé</label>
    {:else if cours.partiel?.auto}
      <span class="epreuve" style="color:{NATURES.partiel.couleur}">Partiel (DS)</span>
    {:else if cours.partiel}
      <span class="epreuve" style="color:{NATURES[cours.partiel.nature].couleur}">{NATURES[cours.partiel.nature].libelle}</span>
      <button class="danger" onclick={() => onpartiel(cours, null)}>Retirer</button>
    {:else}
      {#each Object.entries(NATURES) as [nature, { libelle, couleur }]}
        <button class="marquer" style="--couleur:{couleur}" onclick={() => onpartiel(cours, nature)}>{libelle}</button>
      {/each}
    {/if}
    {#if cours.evenement}<button class="modifier" onclick={onmodifier}>Modifier</button>{/if}
  </div>
</div>

<style>
  .fond { position: fixed; inset: 0; z-index: 20; background: #0009; }
  .panneau {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 21;
    max-height: 85vh;
    overflow: auto;
    padding: 14px 20px calc(24px + env(safe-area-inset-bottom));
    border-radius: 16px 16px 0 0;
    background: var(--surface);
    transition: transform 200ms ease-out;
  }
  .panneau.glisse { transition: none; }
  .bande { width: 48px; height: 5px; margin: 0 auto 16px; border-radius: 3px; }
  h2 { margin: 0 0 12px; font-size: 26px; }
  p { margin: 8px 0; }
  .salle { font-size: 28px; font-weight: 700; color: #fff; }
  .horaire { font-size: 18px; color: #d9d4ee; }
  .secondaire { font-size: 12px; color: var(--texte-discret); }
  .memo { width: 100%; margin-top: 12px; resize: vertical; font-size: 15px; }
  .changement { font-size: 16px; color: var(--jaune); }
  .actions { display: flex; gap: 10px; align-items: center; margin-top: 20px; }
  .actions button { padding: 10px 16px; font-size: 16px; }
  .case { display: flex; gap: 8px; align-items: center; font-size: 16px; }
  .case input { width: 20px; height: 20px; }
  .epreuve { font-weight: 700; }
  .marquer { border: 1px solid var(--couleur); color: var(--couleur); background: transparent; }
  .danger { background: var(--danger); }
  .modifier { margin-left: auto; }
</style>
