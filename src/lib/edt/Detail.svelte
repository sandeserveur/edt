<script>
  import { fade, fly } from 'svelte/transition'
  import { cleJour, formaterDate, formaterHeure } from './dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import { LIBELLES_CHANGEMENT_DETAIL } from '#lib/changements/libelles.js'
  import Icone from '#lib/ui/Icone.svelte'

  let { cours, conges, onclose, onpartiel, onconge, onmemo, onmodifier } = $props()

  let conge = $derived(conges.includes(cleJour(cours.debut)))
  let panneau = $state(null)
  let decalage = $state(0)
  let toucher = $state(null)
  let memo = $state(cours.memo)
  let groupesOuverts = $state(false)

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

<div class="fond-modal" onclick={onclose} role="presentation" transition:fade={{ duration: 150 }}></div>
<div
  class="feuille"
  class:glisse={toucher}
  style="transform:translateY({decalage}px);--couleur:{cours.estEntreprise ? 'var(--info)' : cours.couleur}"
  bind:this={panneau}
  ontouchstart={debutToucher}
  ontouchmove={bougerToucher}
  ontouchend={finToucher}
  ontouchcancel={finToucher}
  role="dialog"
  aria-modal="true"
  aria-label={cours.estEntreprise ? 'Temps en entreprise' : cours.matiereAffichee}
  transition:fly={{ y: 300, duration: 220 }}
>
  <div class="poignee"></div>
  <header>
    <span class="pastille-couleur"></span>
    <div class="titre">
      {#if cours.type || cours.partiel}
        <div class="etiquettes">
          {#if cours.type}<span class="etiquette type">{cours.type}</span>{/if}
          {#if cours.partiel}<span class="etiquette epreuve" style="--epreuve:{NATURES[cours.partiel.nature].couleur}">{NATURES[cours.partiel.nature].libelle}</span>{/if}
        </div>
      {/if}
      <h2>{cours.estEntreprise ? 'Temps en entreprise' : cours.matiereAffichee}</h2>
    </div>
    <button class="bouton-icone" onclick={onclose} aria-label="Fermer"><Icone nom="fermer" /></button>
  </header>

  {#if cours.changement}
    <p class="changement"><Icone nom="attention" taille={18} />{LIBELLES_CHANGEMENT_DETAIL[cours.changement]}</p>
  {/if}

  <ul class="infos">
    <li>
      <Icone nom="horloge" />
      <span><strong class="chiffre">{formaterHeure(cours.debut)} – {formaterHeure(cours.fin)}</strong><span class="secondaire">{formaterDate(cours.debut)}</span></span>
    </li>
    {#if cours.salle}
      <li class="lieu"><Icone nom="lieu" /><strong>{cours.salle}</strong></li>
    {/if}
    {#if cours.enseignants.length}
      <li><Icone nom="personne" /><span class="noms">{#each cours.enseignants as nom}<span>{nom}</span>{/each}</span></li>
    {/if}
    {#if cours.groupes.length}
      <li><Icone nom="groupe" /><span class="puces">{#each cours.groupes.slice(0, groupesOuverts ? undefined : 2) as g}<span class="puce">{g}</span>{/each}{#if cours.groupes.length > 2 && !groupesOuverts}<button class="puce plus" onclick={() => (groupesOuverts = true)}>+{cours.groupes.length - 2}</button>{/if}</span></li>
    {/if}
    {#if !cours.evenement && !cours.estEntreprise}
      <li><Icone nom="texte" /><span class="secondaire">{cours.titre}</span></li>
    {/if}
  </ul>

  <label class="bloc-memo">
    <span class="section">Note perso</span>
    <textarea
      rows="2"
      placeholder="TP à rendre, amener le PC…"
      bind:value={memo}
      onchange={() => onmemo(cours, memo)}
    ></textarea>
  </label>

  {#if cours.estEntreprise}
    <label class="interrupteur">
      <span><strong>Congé ce jour-là</strong><span class="secondaire">La journée sera grisée dans l'emploi du temps</span></span>
      <input type="checkbox" checked={conge} onchange={e => onconge(cleJour(cours.debut), e.currentTarget.checked)} />
    </label>
  {:else if cours.partiel?.auto}
    <p class="secondaire auto"><Icone nom="info" taille={16} />Épreuve détectée automatiquement dans ADE</p>
  {:else if cours.partiel}
    <div class="section">Épreuve</div>
    <div class="actions">
      <span class="marque" style="--couleur-n:{NATURES[cours.partiel.nature].couleur}"><Icone nom="valider" taille={18} />{NATURES[cours.partiel.nature].libelle}</span>
      <button class="bouton-danger" onclick={() => onpartiel(cours, null)}><Icone nom="poubelle" taille={18} />Retirer</button>
    </div>
  {:else}
    <div class="section">Marquer comme épreuve</div>
    <div class="natures">
      {#each Object.entries(NATURES) as [nature, { libelle, couleur }]}
        <button class="marquer" style="--couleur-n:{couleur}" onclick={() => onpartiel(cours, nature)}><span class="point"></span>{libelle}</button>
      {/each}
    </div>
  {/if}

  {#if cours.evenement}
    <button class="modifier" onclick={onmodifier}><Icone nom="crayon" taille={18} />Modifier l'événement</button>
  {/if}
</div>

<style>
  .feuille { transition: transform 200ms var(--courbe); }
  .feuille.glisse { transition: none; }
  header { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 14px; }
  .pastille-couleur { flex-shrink: 0; width: 6px; align-self: stretch; border-radius: 3px; background: var(--couleur); }
  .titre { flex: 1; min-width: 0; }
  .etiquettes { display: flex; gap: 6px; margin-bottom: 6px; }
  .type { background: var(--surface-3); color: var(--texte-2); }
  .epreuve { background: var(--epreuve); color: #111; }
  h2 { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; }
  .changement {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 0 0 12px;
    padding: 10px 12px;
    border-radius: var(--rayon-s);
    background: #fbbf241a;
    color: var(--alerte);
    font-weight: 600;
  }
  .infos { display: flex; flex-direction: column; gap: 14px; margin: 0 0 18px; padding: 0 0 18px; list-style: none; border-bottom: 1px solid var(--bordure); }
  .infos li { display: flex; gap: 14px; align-items: flex-start; color: var(--texte-3); }
  .infos li > span { display: flex; flex-direction: column; min-width: 0; color: var(--texte); }
  .infos strong { font-size: 17px; font-weight: 700; color: var(--texte); }
  .noms span { font-size: 15px; line-height: 1.5; }
  .puces { flex-direction: row !important; flex-wrap: wrap; gap: 6px; }
  .puce { padding: 3px 10px; border-radius: 999px; background: var(--surface-2); font-size: 12px; color: var(--texte-2); }
  .puce.plus { min-height: 0; font-weight: 700; color: var(--accent); }
  .secondaire { font-size: 13px; color: var(--texte-3); }
  .section { display: block; margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--texte-3); }
  .bloc-memo { display: block; margin-bottom: 18px; }
  textarea { width: 100%; resize: none; background: var(--surface-2); border-color: transparent; }
  .natures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .marquer { min-height: 44px; border: 1px solid var(--bordure-forte); background: transparent; color: var(--texte); }
  .marquer .point { width: 10px; height: 10px; border-radius: 50%; background: var(--couleur-n); }
  .actions { display: flex; gap: 10px; align-items: center; }
  .marque {
    flex: 1;
    display: flex;
    gap: 8px;
    align-items: center;
    min-height: 44px;
    padding: 0 14px;
    border-radius: var(--rayon-s);
    background: color-mix(in srgb, var(--couleur-n) 18%, transparent);
    color: var(--couleur-n);
    font-weight: 700;
  }
  .actions button { min-height: 44px; }
  .auto { display: flex; gap: 8px; align-items: center; }
  .interrupteur {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    border-radius: var(--rayon);
    background: var(--surface-2);
  }
  .interrupteur > span { display: flex; flex-direction: column; }
  .interrupteur input { width: 24px; height: 24px; }
  .modifier { width: 100%; min-height: 48px; margin-top: 16px; }
</style>
