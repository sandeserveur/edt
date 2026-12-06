<script>
  import { invalidate } from '$app/navigation'
  import { api } from '$lib/api.js'
  import { rafraichirCompteur } from '$lib/changements/compteur.svelte.js'
  import { LIBELLES_CHANGEMENT } from '$lib/changements/libelles.js'
  import { formaterDate, formaterHeure } from '$lib/edt/dates.js'

  let { data } = $props()

  let changements = $derived(data.changements)

  const creneau = c => `${formaterDate(c.debut)} ${formaterHeure(c.debut)}–${formaterHeure(c.fin)}`

  async function actualiser() {
    await Promise.all([invalidate('app:changements'), rafraichirCompteur()])
  }

  async function marquerVu(c) {
    await api(`/api/changements/${c.id}`, { methode: 'POST' })
    await actualiser()
  }

  async function toutMarquerVu() {
    await api('/api/changements', { methode: 'POST' })
    await actualiser()
  }
</script>

<div class="entete">
  <h1>Changements récents</h1>
  {#if changements.some(c => !c.vu)}<button onclick={toutMarquerVu}>Tout marquer vu</button>{/if}
</div>

{#each changements as c (c.id)}
  <div class="changement" class:vu={c.vu} style="--couleur:{c.couleur}">
    <div class="infos">
      <span class="type {c.type}">{LIBELLES_CHANGEMENT[c.type]}</span>
      <strong>{c.matiereAffichee}</strong>
      {#if c.type === 'nouveau'}
        <span>{creneau(c.apres)}{c.apres.salle ? ` · ${c.apres.salle}` : ''}</span>
      {:else if c.type === 'annule'}
        <span class="barre">{creneau(c.avant)}</span>
      {:else if c.type === 'deplace'}
        <span class="barre">{creneau(c.avant)}</span>
        <span>→ {creneau(c.apres)}</span>
      {:else}
        <span>{creneau(c.apres)}</span>
        <span>{c.avant.salle || '—'} → {c.apres.salle || '—'}</span>
      {/if}
      <span class="detecte">Détecté le {new Date(c.detecteLe).toLocaleDateString('fr-FR')} à {formaterHeure(c.detecteLe)}</span>
    </div>
    {#if !c.vu}<button onclick={() => marquerVu(c)}>Vu</button>{/if}
  </div>
{:else}
  <p class="vide">Aucun changement détecté.</p>
{/each}

<style>
  .entete { display: flex; align-items: center; justify-content: space-between; }
  .changement {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-bottom: 8px;
    padding: 10px;
    border-left: 4px solid var(--couleur);
    border-radius: 8px;
    background: var(--surface);
  }
  .changement.vu { opacity: 0.5; }
  .infos { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
  .infos span { font-size: 12px; color: var(--texte-doux); }
  .type { align-self: flex-start; padding: 0 6px; border-radius: 4px; font-weight: 700; text-transform: uppercase; color: var(--fond) !important; background: var(--jaune); }
  .type.annule { background: #ff5d5d; }
  .type.nouveau { background: #6be3a0; }
  .barre { text-decoration: line-through; }
  .detecte { color: var(--texte-faible) !important; }
  .vide { color: var(--texte-discret); }
</style>
