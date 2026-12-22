<script>
  import { api } from '#lib/api.js'
  import { demarrerSynchro } from '#lib/edt/synchro.svelte.js'
  import Icone from '#lib/ui/Icone.svelte'

  let { data } = $props()

  let reglages = $state(data.reglages)
  let enregistres = $state(JSON.stringify(data.reglages))
  let modifie = $derived(JSON.stringify(reglages) !== enregistres)
  let matieres = $state(data.matieres)
  let message = $state('')
  let ouverte = $state(null)

  async function enregistrer(e) {
    e.preventDefault()
    try {
      reglages = await api('/api/reglages', { methode: 'PUT', corps: $state.snapshot(reglages) })
      enregistres = JSON.stringify(reglages)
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

  const nomDe = cle => {
    const m = matieres.find(autre => autre.cle === cle)
    return m ? m.nom || m.cle : cle
  }
</script>

<header class="titre-page">
  <h1>Réglages</h1>
</header>

<form onsubmit={enregistrer}>
  <h2 class="section-titre">Compte ADE</h2>
  <div class="carte groupe">
    <label class="rangee">
      <span>Numéro étudiant</span>
      <input bind:value={reglages.numero_etudiant} inputmode="numeric" />
    </label>
  </div>

  <h2 class="section-titre">Synchronisation</h2>
  <div class="carte groupe">
    <label class="rangee">
      <span>Mise à jour toutes les<small>minutes</small></span>
      <input type="number" min="5" max="1440" bind:value={reglages.intervalle_maj_min} />
    </label>
    <label class="rangee">
      <span>Jours avant aujourd'hui<small>historique récupéré</small></span>
      <input type="number" min="0" max="365" bind:value={reglages.jours_avant} />
    </label>
    <label class="rangee">
      <span>Jours après aujourd'hui<small>cours à venir récupérés</small></span>
      <input type="number" min="0" max="365" bind:value={reglages.jours_apres} />
    </label>
    <label class="rangee">
      <span>Surveiller les changements<small>jours à venir analysés</small></span>
      <input type="number" min="1" max="365" bind:value={reglages.fenetre_changements_jours} />
    </label>
  </div>
  <button class="bouton-principal enregistrer" class:succes={message === 'Enregistré'} disabled={!modifie}>
    {#if message === 'Enregistré'}<Icone nom="valider" taille={18} />{/if}
    {message || 'Enregistrer'}
  </button>
</form>

<h2 class="section-titre">Matières · {matieres.length}</h2>
<div class="carte groupe">
  {#each matieres as m (m.cle)}
    <div class="matiere" class:fusionnee={!!m.fusionVers}>
      <div class="rangee-matiere">
        <label class="pastille" style="background:{m.couleur}" aria-label="Couleur de {m.nom || m.cle}">
          <input type="color" bind:value={m.couleur} onchange={() => modifierMatiere(m)} disabled={!!m.fusionVers} />
        </label>
        <div class="noms">
          <input class="nom" placeholder={m.cle} bind:value={m.nom} onchange={() => modifierMatiere(m)} disabled={!!m.fusionVers} />
          {#if m.fusionVers}<span class="fusion">Fusionnée dans « {nomDe(m.fusionVers)} »</span>{:else if m.nom}<span class="cle">{m.cle}</span>{/if}
        </div>
        <button class="bouton-icone" onclick={() => (ouverte = ouverte === m.cle ? null : m.cle)} aria-label="Options de {m.nom || m.cle}" aria-expanded={ouverte === m.cle}>
          <span class="chevron" class:tourne={ouverte === m.cle}><Icone nom="bas" taille={18} /></span>
        </button>
      </div>
      {#if ouverte === m.cle}
        <label class="champ options">Fusionner avec une autre matière
          <select bind:value={m.fusionVers} onchange={() => modifierMatiere(m)}>
            <option value={null}>Pas de fusion</option>
            {#each matieres.filter(autre => autre.cle !== m.cle) as autre (autre.cle)}
              <option value={autre.cle}>{autre.nom || autre.cle}</option>
            {/each}
          </select>
        </label>
      {/if}
    </div>
  {/each}
</div>

<h2 class="section-titre">Compte</h2>
<div class="carte groupe">
  <button class="rangee deconnexion" onclick={deconnecter}><Icone nom="sortir" />Se déconnecter</button>
</div>

<style>
  .groupe { overflow: hidden; }
  .rangee {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    padding: 8px 14px;
    font-size: 15px;
  }
  .rangee + .rangee { border-top: 1px solid var(--bordure); }
  .rangee > span { display: flex; flex-direction: column; min-width: 0; }
  .rangee small { font-size: 12px; color: var(--texte-3); }
  .rangee input { width: 96px; min-height: 40px; padding: 6px 12px; text-align: right; background: var(--surface-3); border-color: transparent; font-weight: 600; }
  .rangee input[inputmode='numeric'] { width: 140px; }
  .enregistrer { width: 100%; min-height: 48px; margin-top: 12px; }
  .enregistrer.succes:disabled { color: var(--succes); }
  .matiere { padding: 8px 6px 8px 12px; }
  .matiere + .matiere { border-top: 1px solid var(--bordure); }
  .matiere.fusionnee { opacity: 0.6; }
  .rangee-matiere { display: flex; gap: 12px; align-items: center; }
  .pastille { position: relative; flex-shrink: 0; width: 32px; height: 32px; overflow: hidden; border-radius: 50%; box-shadow: inset 0 0 0 1px #ffffff26; cursor: pointer; }
  .pastille input { position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; padding: 0; border: 0; opacity: 0; cursor: pointer; }
  .noms { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .nom { min-height: 36px; padding: 4px 8px; margin-left: -8px; border-color: transparent; background: transparent; font-size: 15px; font-weight: 600; }
  .nom:focus { background: var(--surface-2); }
  .nom::placeholder { color: var(--texte); opacity: 1; }
  .nom { text-overflow: ellipsis; }
  .cle, .fusion { overflow: hidden; font-size: 12px; color: var(--texte-3); white-space: nowrap; text-overflow: ellipsis; }
  .chevron { display: grid; transition: transform var(--duree) var(--courbe); }
  .chevron.tourne { transform: rotate(180deg); }
  .options { margin: 8px 8px 4px 44px; }
  .deconnexion { justify-content: flex-start; width: 100%; border-radius: 0; background: transparent; color: var(--danger); }
</style>
