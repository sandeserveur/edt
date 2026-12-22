<script>
  import { fade, fly } from 'svelte/transition'
  import Icone from '#lib/ui/Icone.svelte'
  import { glisser } from '#lib/ui/glisser.js'

  const NUANCIER = ['#2f80ed', '#7c5cf0', '#e05297', '#e5484d', '#f08c2e', '#e2b714', '#30a46c', '#12a5a5']

  let { valeurs, onenregistrer, onsupprimer, onclose } = $props()

  let f = $state({ ...valeurs })
  const initial = JSON.stringify(valeurs)
  let modifie = $derived(!valeurs.id || JSON.stringify(f) !== initial)
  let erreur = $state('')
  const ouvertLe = Date.now()

  const horodatage = (date, heure) => new Date(`${date}T${heure}`).getTime()

  function lendemain(date) {
    const d = new Date(`${date}T00:00`)
    d.setDate(d.getDate() + 1)
    return d.getTime()
  }

  function fermer() {
    if (Date.now() - ouvertLe > 400) onclose()
  }

  async function enregistrer(e) {
    e.preventDefault()
    try {
      await onenregistrer({
        titre: f.titre,
        debut: f.journee ? horodatage(f.date, '00:00') : horodatage(f.date, f.debut),
        fin: f.journee ? lendemain(f.date) : horodatage(f.date, f.fin),
        lieu: f.lieu,
        couleur: f.couleur,
        journee: f.journee,
        repetition: f.repetition,
        jusqua: f.repetition === 'hebdo' && f.jusqua ? horodatage(f.jusqua, '23:59') : null,
        genre: f.genre
      })
    } catch (err) {
      erreur = err.message
    }
  }
</script>

<div class="fond-modal" onclick={fermer} role="presentation" transition:fade={{ duration: 150 }}></div>
<form class="feuille" onsubmit={enregistrer} transition:fly={{ y: 300, duration: 220 }} style="--couleur:{f.couleur}" use:glisser={fermer}>
  <button type="button" class="poignee"></button>
  <header>
    <h2>{f.id ? "Modifier l'événement" : 'Nouvel événement'}</h2>
    <button type="button" class="bouton-icone" onclick={onclose} aria-label="Fermer"><Icone nom="fermer" /></button>
  </header>
  <div class="segmente genre">
    <button type="button" class:actif={f.genre === 'perso'} onclick={() => (f.genre = 'perso')}>Perso</button>
    <button type="button" class:actif={f.genre === 'cours'} onclick={() => (f.genre = 'cours')}>Cours</button>
  </div>
  {#if f.genre === 'cours'}<p class="aide">Tu pourras le marquer Partiel, QCM ou Oral depuis sa fiche, comme un cours ADE.</p>{/if}
  <label class="champ">Titre <input bind:value={f.titre} required placeholder="Oral d'anglais" /></label>
  <div class="ligne">
    <label class="champ">Date <input type="date" bind:value={f.date} required /></label>
    <label class="case"><input type="checkbox" bind:checked={f.journee} /> Journée entière</label>
  </div>
  {#if !f.journee}
    <div class="ligne">
      <label class="champ">Début <input type="time" bind:value={f.debut} required /></label>
      <label class="champ">Fin <input type="time" bind:value={f.fin} required /></label>
    </div>
  {/if}
  <label class="champ">Lieu <input bind:value={f.lieu} placeholder="Optionnel" /></label>
  <div class="champ">
    Couleur
    <div class="nuancier">
      {#each NUANCIER as couleur}
        <button type="button" class="nuance" class:choisie={f.couleur.toLowerCase() === couleur} style="background:{couleur}" onclick={() => (f.couleur = couleur)} aria-label="Couleur {couleur}"></button>
      {/each}
      <label class="nuance perso" class:choisie={!NUANCIER.includes(f.couleur.toLowerCase())} aria-label="Autre couleur">
        <input type="color" bind:value={f.couleur} />
      </label>
    </div>
  </div>
  <label class="champ">Répétition
    <select bind:value={f.repetition}>
      <option value="aucune">Aucune</option>
      <option value="hebdo">Chaque semaine</option>
    </select>
  </label>
  {#if f.repetition === 'hebdo'}
    <label class="champ">Jusqu'au (optionnel) <input type="date" bind:value={f.jusqua} min={f.date} /></label>
  {/if}
  {#if erreur}<p class="message-erreur"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
  <button class="bouton-principal enregistrer" disabled={!modifie}>Enregistrer</button>
  {#if f.id}<button type="button" class="bouton-danger supprimer" onclick={onsupprimer}><Icone nom="poubelle" taille={18} />Supprimer</button>{/if}
</form>

<style>
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  h2 { font-size: 22px; font-weight: 800; }
  .genre { margin-bottom: 14px; }
  .aide { margin: -6px 0 14px; font-size: 13px; color: var(--texte-3); }
  .champ { margin-bottom: 14px; }
  .ligne { display: flex; gap: 12px; align-items: flex-end; }
  .ligne .champ { min-width: 0; }
  .ligne input { width: 100%; }
  .case { display: flex; flex: 1; gap: 10px; align-items: center; min-height: 44px; margin-bottom: 14px; font-size: 15px; }
  .nuancier { display: flex; flex-wrap: wrap; gap: 10px; }
  .nuance {
    position: relative;
    width: 36px;
    min-width: 0;
    height: 36px;
    min-height: 0;
    padding: 0;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px #ffffff26;
  }
  .nuance.choisie { box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--texte); }
  .nuance.perso {
    display: grid;
    place-items: center;
    overflow: hidden;
    background: conic-gradient(#f87171, #fbbf24, #4ade80, #60a5fa, #a78bfa, #f472b6, #f87171);
    cursor: pointer;
  }
  .nuance.perso input { width: 100%; height: 100%; min-height: 0; padding: 0; border: 0; opacity: 0; cursor: pointer; }
  .enregistrer { width: 100%; min-height: 50px; margin-top: 6px; font-size: 16px; }
  .supprimer { width: 100%; min-height: 46px; margin-top: 10px; }
</style>
