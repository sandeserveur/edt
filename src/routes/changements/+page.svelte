<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import { rafraichirCompteur } from '#lib/changements/compteur.svelte.js'
  import { LIBELLES_CHANGEMENT } from '#lib/changements/libelles.js'
  import { formaterDate, formaterHeure } from '#lib/edt/dates.js'
  import Icone from '#lib/ui/Icone.svelte'

  const STYLES = {
    deplace: { icone: 'horloge', couleur: 'var(--alerte)' },
    salle: { icone: 'lieu', couleur: 'var(--info)' },
    annule: { icone: 'fermer', couleur: 'var(--danger)' },
    nouveau: { icone: 'plus', couleur: 'var(--succes)' }
  }

  let { data } = $props()

  let changements = $derived(data.changements)
  let nonVus = $derived(changements.filter(c => !c.vu))
  let vus = $derived(changements.filter(c => c.vu))

  const heures = c => `${formaterHeure(c.debut)}–${formaterHeure(c.fin)}`

  function detecte(t) {
    const jours = Math.floor((Date.now() - t) / 86400000)
    if (jours < 1) return `aujourd'hui à ${formaterHeure(t)}`
    if (jours < 2) return `hier à ${formaterHeure(t)}`
    if (jours < 7) return `il y a ${jours} jours`
    return `le ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
  }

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

{#snippet carte(c)}
  {@const style = STYLES[c.type]}
  {@const reference = c.apres ?? c.avant}
  <article class="carte changement" class:vu={c.vu} style="--type:{style.couleur};--couleur:{c.couleur}">
    <span class="icone-type"><Icone nom={style.icone} taille={18} epaisseur={2.2} /></span>
    <div class="infos">
      <div class="entete">
        <span class="type">{LIBELLES_CHANGEMENT[c.type]}</span>
        <span class="detecte">{detecte(c.detecteLe)}</span>
      </div>
      <strong class="matiere">{c.matiereAffichee}</strong>
      <span class="jour">{formaterDate(reference.debut)}</span>
      <div class="diff chiffre">
        {#if c.type === 'nouveau'}
          <span class="apres">{heures(c.apres)}</span>{#if c.apres.salle}<span class="lieu">{c.apres.salle}</span>{/if}
        {:else if c.type === 'annule'}
          <span class="avant">{heures(c.avant)}{c.avant.salle ? ` · ${c.avant.salle}` : ''}</span>
        {:else if c.type === 'deplace'}
          <span class="avant">{formaterDate(c.avant.debut) === formaterDate(c.apres.debut) ? '' : `${formaterDate(c.avant.debut)} `}{heures(c.avant)}</span>
          <span class="apres"><Icone nom="fleche" taille={14} />{formaterDate(c.avant.debut) === formaterDate(c.apres.debut) ? '' : `${formaterDate(c.apres.debut)} `}{heures(c.apres)}</span>
        {:else}
          <span class="lieu-seul">{heures(c.apres)}</span>
          <span class="avant">{c.avant.salle || '—'}</span>
          <span class="apres"><Icone nom="fleche" taille={14} />{c.apres.salle || '—'}</span>
        {/if}
      </div>
    </div>
    {#if !c.vu}
      <button class="bouton-icone vu-bouton" onclick={() => marquerVu(c)} aria-label="Marquer comme vu"><Icone nom="valider" /></button>
    {/if}
  </article>
{/snippet}

<header class="titre-page">
  <h1>Changements</h1>
  {#if nonVus.length > 1}<button class="bouton-fantome" onclick={toutMarquerVu}><Icone nom="valider" taille={18} />Tout vu</button>{/if}
</header>

<p class="sous-titre">Effacés automatiquement le lendemain du cours, ou 14 jours après avoir été vus.</p>

{#if nonVus.length}
  <h2 class="section-titre">Non vus · {nonVus.length}</h2>
  {#each nonVus as c (c.id)}{@render carte(c)}{/each}
{/if}

{#if vus.length}
  <h2 class="section-titre">Déjà vus</h2>
  {#each vus as c (c.id)}{@render carte(c)}{/each}
{/if}

{#if !changements.length}
  <div class="vide carte">
    <Icone nom="cloche" taille={32} epaisseur={1.5} />
    <p>Aucun changement en cours.</p><p class="explication">Tu seras prévenu ici dès qu'un cours bouge, change de salle ou est annulé.</p>
  </div>
{/if}

<style>
  .changement {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin-bottom: 8px;
    padding: 12px 8px 12px 12px;
  }
  .icone-type {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--type) 18%, transparent);
    color: var(--type);
  }
  .infos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .entete { display: flex; justify-content: space-between; gap: 8px; }
  .type { font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: var(--type); }
  .detecte { font-size: 12px; color: var(--texte-2); white-space: nowrap; }
  .matiere { font-size: 15px; font-weight: 700; }
  .jour { font-size: 13px; color: var(--texte-2); }
  .jour::first-letter { text-transform: uppercase; }
  .diff { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; margin-top: 6px; font-size: 14px; color: var(--texte-3); }
  .avant { text-decoration: line-through; color: var(--texte-3); }
  .apres { display: inline-flex; gap: 6px; align-items: center; font-weight: 700; color: var(--texte); }
  .apres :global(svg) { color: var(--type); }
  .lieu, .lieu-seul { color: var(--texte-2); }
  .lieu-seul { width: 100%; }
  .vu-bouton { color: var(--accent); }
  .changement.vu { background: transparent; box-shadow: inset 0 0 0 1px var(--bordure); }
  .changement.vu .icone-type { background: var(--surface-2); color: var(--texte-3); }
  .changement.vu .type { color: var(--texte-3); }
  .changement.vu .matiere { color: var(--texte-2); font-weight: 600; }
  .changement.vu .apres { color: var(--texte-2); }
  .vide { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .vide p { margin: 0; }
  .explication { max-width: 260px; font-size: 13px; color: var(--texte-3); }
</style>
