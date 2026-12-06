<script>
  import { onMount } from 'svelte'
  import { cleJour, formaterHeure } from './dates.js'
  import { salleCourte } from './salle.js'

  let { cours, onselect } = $props()

  let maintenant = $state(Date.now())

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  let duJour = $derived(cours.filter(c => !c.estEntreprise && cleJour(c.debut) === cleJour(maintenant)).toSorted((a, b) => a.debut - b.debut))
  let enCours = $derived(duJour.find(c => c.debut <= maintenant && c.fin > maintenant))
  let ensuite = $derived(duJour.find(c => c.debut > maintenant))
</script>

{#snippet carte(c, libelle, actuel)}
  <button class="carte" style="--couleur:{c.couleur}" onclick={() => onselect(c)}>
    <span class="libelle" class:actuel>{libelle}</span>
    <span class="nom"><strong>{c.matiereAffichee}</strong>{c.salle ? ` · ${salleCourte(c.salle)}` : ''}</span>
  </button>
{/snippet}

{#if enCours || ensuite}
  <div class="bandeau">
    {#if enCours}{@render carte(enCours, `Maintenant → ${formaterHeure(enCours.fin)}`, true)}{/if}
    {#if ensuite}{@render carte(ensuite, `Ensuite · ${formaterHeure(ensuite.debut)}`, false)}{/if}
  </div>
{/if}

<style>
  .bandeau { display: flex; gap: 6px; margin-top: 10px; }
  .carte {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 6px 8px;
    border-radius: 8px;
    border-left: 3px solid var(--couleur);
    background: var(--surface);
    font-size: 13px;
    text-align: left;
  }
  .libelle { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--texte-doux); }
  .libelle.actuel { color: var(--erreur); }
  .nom { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
