<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import { estAujourdhui, formaterHeure } from '#lib/edt/dates.js'
  import { formaterNombre, nomMatiere, nomUe } from '#lib/notes/libelles.js'
  import { MINIMUM_MATIERE } from '#lib/notes/moyennes.js'

  const STATUTS = ['ok', 'sous-moyenne', 'sous-minimum', 'vide']

  let { data } = $props()

  let releve = $derived(data.releve)
  let choisie = $state(null)
  let parDefaut = $derived(releve.periodes.findLast(p => p.ues.some(u => u.statut !== 'vide'))?.libelle ?? releve.periodes[0]?.libelle)
  let active = $derived(releve.periodes.find(p => p.libelle === (choisie ?? parDefaut)) ?? { libelle: null, ues: [] })
  let actualisation = $state(false)
  let ajoutPour = $state(null)
  let saisie = $state({ note: '', bareme: 20, coefficient: 1, libelle: '' })
  let erreur = $state('')

  let derniereMaj = $derived(releve.derniereMaj ? new Date(releve.derniereMaj) : null)
  let comptes = $derived(Object.fromEntries(STATUTS.map(s => [s, active.ues.filter(u => u.statut === s).length])))

  const moyenne = valeur => (valeur === null ? '—' : formaterNombre(Math.round(valeur * 100) / 100))

  async function actualiser() {
    actualisation = true
    await api('/api/notes/synchro', { methode: 'POST' }).catch(() => {})
    await invalidate('app:notes')
    actualisation = false
  }

  function ouvrirAjout(matiere) {
    ajoutPour = ajoutPour === matiere.libelle ? null : matiere.libelle
    saisie = { note: '', bareme: 20, coefficient: 1, libelle: '' }
    erreur = ''
  }

  async function ajouter(e) {
    e.preventDefault()
    try {
      await api('/api/notes/manuelles', { methode: 'POST', corps: { periode: active.libelle, matiere: ajoutPour, ...saisie } })
    } catch (err) {
      erreur = err.message
      return
    }
    ajoutPour = null
    await invalidate('app:notes')
  }

  async function supprimer(note) {
    await api(`/api/notes/manuelles/${note.id}`, { methode: 'DELETE' })
    await invalidate('app:notes')
  }
</script>

<div class="entete">
  <h1>Notes</h1>
  <button onclick={actualiser} disabled={actualisation}>{actualisation ? 'Actualisation…' : 'Actualiser'}</button>
</div>
<p class="etat">
  {#if derniereMaj}PRONOTE lu {estAujourdhui(derniereMaj) ? '' : `le ${derniereMaj.toLocaleDateString('fr-FR')} `}à {formaterHeure(derniereMaj)}{:else}Pas encore lu{/if}
  {#if releve.erreur}<span class="erreur">· {releve.erreur}</span>{/if}
</p>

{#if releve.periodes.length > 1}
  <div class="onglets">
    {#each releve.periodes as p (p.libelle)}
      <button class:actif={p.libelle === active.libelle} onclick={() => (choisie = p.libelle)}>{p.libelle}</button>
    {/each}
  </div>
{/if}

<div class="resume">
  <span class="ok"><strong>{comptes.ok}</strong> UE au-dessus de 10</span>
  {#if comptes['sous-moyenne'] + comptes['sous-minimum']}<span class="alerte"><strong>{comptes['sous-moyenne'] + comptes['sous-minimum']}</strong> à rattraper</span>{/if}
  {#if comptes.vide}<span><strong>{comptes.vide}</strong> sans note</span>{/if}
</div>

{#each active.ues as ue (ue.libelle)}
  <section class="ue">
    <header>
      <div>
        <h2>{nomUe(ue.libelle)}</h2>
        <span class="details">coef {formaterNombre(ue.coefficient)}{ue.ects ? ` · ${formaterNombre(ue.ects)} ECTS` : ''}</span>
      </div>
      <strong class="moyenne-ue {ue.statut}">{moyenne(ue.moyenne)}</strong>
    </header>
    {#if ue.besoin !== null}
      <p class="besoin" class:impossible={ue.besoin > 20}>
        {#if ue.besoin > 20}10 n'est plus atteignable dans cette UE{:else}Il te faut <strong>{moyenne(ue.besoin)}</strong> sur ce qui reste : {ue.restant.map(nomMatiere).join(', ')}{/if}
      </p>
    {/if}

    {#each ue.matieres as matiere (matiere.libelle)}
      <div class="matiere" class:sans-poids={matiere.coefficient === 0}>
        <div class="ligne">
          <span class="nom">{nomMatiere(matiere.libelle)} <span class="details">coef {formaterNombre(matiere.coefficient)}</span></span>
          <span class="moyenne" class:basse={matiere.coefficient > 0 && matiere.moyenne !== null && matiere.moyenne < MINIMUM_MATIERE}>{#if matiere.depuisBulletin}<span class="details">bulletin </span>{/if}{moyenne(matiere.moyenne)}</span>
        </div>
        <div class="notes">
          {#each matiere.notes as note (note.id)}
            <span class="note" class:manuelle={note.manuelle}>
              {formaterNombre(note.note)}/{formaterNombre(note.bareme)}
              {#if note.coefficient !== 1}<small>×{formaterNombre(note.coefficient)}</small>{/if}
              {#if note.libelle}<small>{note.libelle}</small>{/if}
              {#if note.manuelle}<button class="retirer" onclick={() => supprimer(note)} aria-label="Supprimer">✕</button>{/if}
            </span>
          {/each}
          <button class="ajouter" onclick={() => ouvrirAjout(matiere)}>+ note</button>
        </div>
        {#if ajoutPour === matiere.libelle}
          <form onsubmit={ajouter}>
            <label>Note <input type="number" step="0.01" min="0" bind:value={saisie.note} required /></label>
            <label>Sur <input type="number" step="0.01" min="1" bind:value={saisie.bareme} required /></label>
            <label>Coef <input type="number" step="0.01" min="0" bind:value={saisie.coefficient} required /></label>
            <label class="large">Origine <input bind:value={saisie.libelle} placeholder="Moodle, TP…" /></label>
            <button>Ajouter</button>
            {#if erreur}<p class="erreur">{erreur}</p>{/if}
          </form>
        {/if}
      </div>
    {/each}
  </section>
{:else}
  <p class="vide">Aucune note récupérée pour l'instant.</p>
{/each}

<style>
  .entete { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .etat { margin: 0 0 12px; font-size: 12px; color: var(--texte-discret); }
  .erreur { color: var(--erreur); }
  .onglets { display: flex; gap: 6px; margin-bottom: 12px; }
  .onglets button { flex: 1; padding: 8px; border-radius: 10px; background: var(--surface); color: var(--texte-doux); }
  .onglets button.actif { background: var(--accent); color: var(--texte); font-weight: 700; }
  .resume {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-bottom: 12px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--surface);
    font-size: 14px;
    color: var(--texte-doux);
  }
  .resume strong { font-size: 18px; color: var(--texte); }
  .resume .ok strong { color: #3ddc84; }
  .resume .alerte strong { color: var(--erreur); }
  .moyenne-ue.ok { color: #3ddc84; }
  .moyenne-ue.sous-moyenne, .moyenne-ue.sous-minimum { color: var(--erreur); }
  .besoin { margin: 0 0 6px; font-size: 13px; color: var(--texte-doux); }
  .besoin strong { color: var(--texte); }
  .besoin.impossible strong { color: var(--erreur); }
  .basse { color: var(--erreur) !important; }
  .ue { margin-bottom: 12px; padding: 12px; border-radius: 10px; background: var(--surface); }
  .ue header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
  .ue header strong { font-size: 20px; }
  h2 { margin: 0; font-size: 15px; }
  .details { font-size: 11px; font-weight: 400; color: var(--texte-discret); }
  .matiere { padding: 8px 0; border-top: 1px solid var(--bordure); }
  .matiere.sans-poids { opacity: 0.6; }
  .ligne { display: flex; justify-content: space-between; gap: 8px; font-size: 14px; }
  .moyenne { font-weight: 700; }
  .notes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .note { display: flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: var(--bouton); font-size: 13px; }
  .note.manuelle { border: 1px dashed var(--accent); }
  .note small { color: var(--texte-discret); }
  .retirer { padding: 0 2px; background: none; color: var(--texte-discret); }
  .ajouter { padding: 2px 8px; border-radius: 999px; font-size: 12px; background: none; border: 1px solid var(--bordure); color: var(--texte-doux); }
  form { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: 8px; }
  form label { display: flex; flex-direction: column; gap: 2px; width: 70px; font-size: 11px; color: var(--texte-doux); }
  form label.large { flex: 1; min-width: 120px; }
  form input { width: 100%; }
  form .erreur { width: 100%; margin: 0; font-size: 13px; }
  .vide { color: var(--texte-discret); }
</style>
