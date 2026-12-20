<script>
  import { api } from '#lib/api.js'
  import { demarrerSynchro } from '#lib/edt/synchro.svelte.js'

  let { data } = $props()

  let reglages = $state(data.reglages)
  let matieres = $state(data.matieres)
  let message = $state('')

  async function enregistrer(e) {
    e.preventDefault()
    try {
      reglages = await api('/api/reglages', { methode: 'PUT', corps: $state.snapshot(reglages) })
      demarrerSynchro(reglages.intervalle_maj_min)
      message = 'Enregistré'
    } catch {
      message = 'Erreur'
    }
    setTimeout(() => (message = ''), 2000)
  }

  async function modifierMatiere(m) {
    try {
      await api('/api/matieres', { methode: 'PUT', corps: { cle: m.cle, nom: m.nom, couleur: m.couleur, fusionVers: m.fusionVers } })
    } catch (e) {
      alert(e.message)
      m.fusionVers = null
    }
  }

  async function deconnecter() {
    await api('/api/logout', { methode: 'POST' })
    location.href = '/login'
  }
</script>

<h1>Réglages</h1>

<form onsubmit={enregistrer}>
  <label>Numéro étudiant <input bind:value={reglages.numero_etudiant} inputmode="numeric" /></label>
  <label>Mise à jour toutes les (min) <input type="number" min="5" max="1440" bind:value={reglages.intervalle_maj_min} /></label>
  <label>Jours récupérés avant aujourd'hui <input type="number" min="0" max="365" bind:value={reglages.jours_avant} /></label>
  <label>Jours récupérés après aujourd'hui <input type="number" min="0" max="365" bind:value={reglages.jours_apres} /></label>
  <label>Changements surveillés sur (jours) <input type="number" min="1" max="365" bind:value={reglages.fenetre_changements_jours} /></label>
  <button>Enregistrer</button>
  {#if message}<span>{message}</span>{/if}
</form>

<h1>Matières</h1>
{#each matieres as m (m.cle)}
  <div class="matiere">
    <input type="color" bind:value={m.couleur} onchange={() => modifierMatiere(m)} disabled={!!m.fusionVers} />
    <div class="champs">
      <input placeholder={m.cle} bind:value={m.nom} onchange={() => modifierMatiere(m)} disabled={!!m.fusionVers} />
      <select bind:value={m.fusionVers} onchange={() => modifierMatiere(m)}>
        <option value={null}>Pas de fusion</option>
        {#each matieres.filter(autre => autre.cle !== m.cle) as autre (autre.cle)}
          <option value={autre.cle}>Fusionner dans « {autre.nom || autre.cle} »</option>
        {/each}
      </select>
    </div>
  </div>
{/each}

<button class="deconnexion" onclick={deconnecter}>Se déconnecter</button>

<style>
  form { display: flex; flex-direction: column; gap: 12px; max-width: 420px; }
  label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: var(--texte-doux); }
  form button { align-self: flex-start; }
  .matiere { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 12px; max-width: 520px; }
  .matiere input[type='color'] { width: 44px; height: 44px; padding: 2px; flex-shrink: 0; }
  .champs { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
  .champs select { font-size: 12px; }
  .deconnexion { margin-top: 24px; background: var(--danger); }
</style>
